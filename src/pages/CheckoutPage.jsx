import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Info, Loader2, Lock, MapPin, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import * as bc from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { Dropdown } from '../components/common/Dropdown.jsx';
import { PrivacyConsent } from '../components/common/PrivacyConsent.jsx';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { Breadcrumbs, EmptyState } from '../components/common/StateFeedback.jsx';
import { CheckoutSteps } from '../components/shop/CheckoutSteps.jsx';
import { ContactCard, FieldError, TextField } from '../components/shop/ContactFields.jsx';
import { DELIVERY_UNAVAILABLE_MESSAGE, DeliveryCheck, DeliveryOptions } from '../components/shop/DeliveryCheck.jsx';
import { isDeliveryCoupon, PromoCode } from '../components/shop/PromoCode.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { useStore } from '../store/StoreContext.jsx';
import { clearOrderOnlyDetails, hasRecipient, useCheckoutDetails, validateContact } from '../store/useCheckoutDetails.js';
import { useDeliveryQuote } from '../store/useDeliveryQuote.js';
import { formatPrice } from '../utils/format.js';
import { formatCanadianPostalInput, validateCanadianPostalCode } from '../utils/postal.js';
import '../styles/delivery.css';
import '../styles/checkout.css';

// On-site checkout. The shopper never leaves this site.
//   Step 1 (bag page): contact details, recipient + delivery address, delivery option — entered once.
//   Step 2 Details (here): read-only summary cards of the above, each with Edit / Change, plus billing.
//   Step 3 Payment: the server (/api/checkout, server/checkout.js) saves billing and creates the BigCommerce
//     order; the card is typed into Moneris's Hosted Tokenization iframe. "Pay" asks that iframe for a
//     temporary token (postMessage "tokenize") and sends only the token to our server, which charges the
//     order's own total with Moneris and records the result.
//   Step 4 Confirmation: only after the server has verified the Moneris result and recorded the paid order.

// Hosted Tokenization response codes (Moneris Hosted Solutions setup guide).
const TOKEN_ERRORS = {
  940: 'The secure card form isn’t set up correctly (Moneris profile). Please call us — you have not been charged.',
  941: 'We couldn’t read your card details. Please try again.',
  942: 'The secure card form isn’t set up for this website (Moneris profile or website address). Please call us — you have not been charged.',
  943: 'Please check the card number.',
  944: 'Please check the expiry date (MMYY, not in the past).',
  945: 'Please check the security code (3 or 4 digits).',
};
const TOKEN_TIMEOUT_MS = 20_000;

// The order being paid (survives refresh / closed tab, so a submitted payment is checked — and never paid
// twice — before another one starts) and the last confirmation (so a refresh still shows it). No card data.
const PENDING_KEY = 'ltf-checkout-pending';
const CONFIRMATION_KEY = 'ltf-checkout-confirmation';

const readJson = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key)) ?? null;
  } catch {
    return null;
  }
};
const writeJson = (storage, key, value) => {
  try {
    if (value == null) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(value));
  } catch {
    // storage blocked: the flow still works, only refresh recovery is lost
  }
};

/** Reads the Hosted Tokenization reply: { dataKey } or { error }. responseCode is a list when expiry/CVV are on. */
function readTokenReply(data) {
  let reply = data;
  if (typeof reply === 'string') {
    try {
      reply = JSON.parse(reply);
    } catch {
      reply = null;
    }
  }
  const codes = [].concat(reply?.responseCode ?? []).map(String);
  if (reply?.dataKey && codes.length > 0 && codes.every((c) => c === '001')) return { dataKey: String(reply.dataKey) };
  const bad = codes.find((c) => c !== '001');
  return { error: TOKEN_ERRORS[bad] || 'We couldn’t read your card details. Please check them and try again.' };
}

// Card brands shown on the payment step. Moneris has no API that reports which brands a merchant account
// accepts, so this list matches the card brands the site footer already advertises (Visa, Mastercard,
// American Express). Interac and Apple Pay are left out on purpose: the Moneris Hosted Tokenization form
// takes credit card numbers only. If the Moneris account doesn't accept a brand, remove it here.
function CardBrands() {
  return (
    <ul className="co-brands" aria-label="Accepted cards: Visa, Mastercard, American Express">
      <li title="Visa">
        <svg viewBox="0 0 40 26" aria-hidden="true">
          <text x="20" y="17.6" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11.5" fontWeight="900" fontStyle="italic" fill="#1A1F71" letterSpacing="0.4">
            VISA
          </text>
        </svg>
      </li>
      <li title="Mastercard">
        <svg viewBox="0 0 40 26" aria-hidden="true">
          <circle cx="16" cy="13" r="7" fill="#EB001B" />
          <circle cx="24" cy="13" r="7" fill="#F79E1B" />
          <path d="M20 7.26a7 7 0 0 1 0 11.48a7 7 0 0 1 0-11.48z" fill="#FF5F00" />
        </svg>
      </li>
      <li title="American Express" className="is-amex">
        <svg viewBox="0 0 40 26" aria-hidden="true">
          <rect width="40" height="26" fill="#006FCF" />
          <text x="20" y="16.8" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="9" fontWeight="900" fill="#ffffff" letterSpacing="0.6">
            AMEX
          </text>
        </svg>
      </li>
    </ul>
  );
}

const amount = (v) => formatPrice(Number(v) || 0);
const fullName = (o) => [o?.firstName, o?.lastName].filter(Boolean).join(' ');

function validateBilling(b, country) {
  const errors = {};
  if (!b.address1.trim()) errors.billingAddress1 = 'Enter the billing street address.';
  if (!b.city.trim()) errors.billingCity = 'Enter the billing city.';
  if (!b.countryCode) errors.billingCountry = 'Choose the billing country.';
  if ((country?.statesOrProvinces ?? []).length > 0 && !b.stateOrProvinceCode) errors.billingState = 'Choose a province or state.';
  if (b.countryCode === 'CA') {
    const r = validateCanadianPostalCode(b.postalCode);
    if (!r.isValid) errors.billingPostalCode = r.error;
  } else if (!b.postalCode.trim()) {
    errors.billingPostalCode = 'Enter the billing postal code.';
  }
  return errors;
}

function Notice({ kind = 'info', children }) {
  const Icon = kind === 'error' ? AlertCircle : kind === 'success' ? CheckCircle2 : ShieldCheck;
  return (
    <div
      className={`co-banner${kind === 'error' ? ' is-error' : kind === 'success' ? ' is-success' : ''}`}
      role={kind === 'error' ? 'alert' : 'status'}
    >
      <Icon size={20} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

/** A Details summary card: icon + heading, content, and an optional Edit / Change action. */
function SummaryCard({ icon: Icon, title, id, action, children, editing = false }) {
  return (
    <section className={`co-card co-summary-card${editing ? ' is-editing' : ''}`} aria-labelledby={id}>
      <div className="co-card-head">
        <div className="dlv-head">
          <Icon size={20} className="is-olive" />
          <h2 id={id} className="dlv-title">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function AddressLines({ a }) {
  return (
    <>
      {a.address1}
      {a.address2 ? `, ${a.address2}` : ''}
      <br />
      {[a.city, a.stateOrProvinceCode || a.stateOrProvince].filter(Boolean).join(', ')} {a.postalCode}
      <br />
      {a.countryCode === 'CA' ? 'Canada' : a.countryCode}
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Order confirmation (only ever rendered from the server's verified, recorded BigCommerce order)

function Confirmation({ order }) {
  const date = order.dateCreated ? new Date(order.dateCreated) : null;
  const t = order.totals ?? {};
  return (
    <div className="co-confirm animate-fade-up">
      <Notice kind="success">
        <p className="co-banner-title">Thank you — your order #{order.orderId} is confirmed.</p>
        <p>
          Your payment was approved and the order is recorded with our store
          {order.customer?.email ? (
            <>
              {' '}for <strong>{order.customer.email}</strong>
            </>
          ) : null}
          . Questions? Call <strong>{BUSINESS_INFO.phone}</strong>.
        </p>
      </Notice>

      <div className="co-confirm-grid">
        <section className="co-card">
          <h2 className="co-card-title">Order details</h2>
          <dl className="co-dl">
            <div>
              <dt>Order number</dt>
              <dd>#{order.orderId}</dd>
            </div>
            {date && !Number.isNaN(date.getTime()) && (
              <div>
                <dt>Order date</dt>
                <dd>{date.toLocaleString('en-CA', { dateStyle: 'long', timeStyle: 'short' })}</dd>
              </div>
            )}
            <div>
              <dt>Order status</dt>
              <dd>{order.status}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>
                {order.payment?.status || 'Paid'}
                {order.payment?.last4 ? ` · card ending ${order.payment.last4}` : ''}
                {order.payment?.reference ? <span className="co-muted-inline"> · Ref. {order.payment.reference}</span> : null}
              </dd>
            </div>
          </dl>
          <h3 className="co-card-sub">Customer</h3>
          <p className="co-text">
            {fullName(order.customer)}
            <br />
            {order.customer?.email}
            {order.customer?.phone ? (
              <>
                <br />
                {order.customer.phone}
              </>
            ) : null}
          </p>
        </section>

        <section className="co-card">
          <h2 className="co-card-title">Delivery</h2>
          {order.shipping?.length ? (
            order.shipping.map((s, i) => (
              <div key={i} className="co-text">
                <p className="co-strong">
                  {fullName(s)}
                  {s.phone ? ` · ${s.phone}` : ''}
                </p>
                <p>
                  {s.address1}
                  {s.address2 ? `, ${s.address2}` : ''}
                  <br />
                  {[s.city, s.state].filter(Boolean).join(', ')} {s.postalCode}
                  <br />
                  {s.country}
                </p>
                {s.method && (
                  <p className="co-chip">
                    {s.method}
                    {s.cost != null ? ` · ${Number(s.cost) === 0 ? 'Free' : amount(s.cost)}` : ''}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="co-text">No delivery needed for this order.</p>
          )}
        </section>
      </div>

      <section className="co-card">
        <h2 className="co-card-title">Items</h2>
        <ul className="co-items">
          {order.items?.map((item) => (
            <li key={item.id} className="co-item">
              <div className="co-item-body">
                <p className="co-strong">
                  {item.name} <span className="co-muted-inline">× {item.quantity}</span>
                </p>
                {item.options?.map((o) => (
                  <p key={o.name} className="co-item-opt">
                    {o.name}: <span>{o.value}</span>
                  </p>
                ))}
              </div>
              <p className="co-strong tabular-price">{amount(item.total)}</p>
            </li>
          ))}
        </ul>
        <dl className="co-totals">
          <div>
            <dt>Subtotal</dt>
            <dd>{amount(t.subtotal)}</dd>
          </div>
          <div>
            <dt>Delivery</dt>
            <dd>{Number(t.shipping) === 0 ? 'Free' : amount(t.shipping)}</dd>
          </div>
          {Number(t.handling) > 0 && (
            <div>
              <dt>Handling</dt>
              <dd>{amount(t.handling)}</dd>
            </div>
          )}
          {Number(t.discount) > 0 && (
            <div>
              <dt>Discounts</dt>
              <dd className="is-discount">−{amount(t.discount)}</dd>
            </div>
          )}
          {Number(t.coupon) > 0 && (
            <div>
              <dt>Promo codes</dt>
              <dd className="is-discount">−{amount(t.coupon)}</dd>
            </div>
          )}
          <div>
            <dt>Taxes</dt>
            <dd>{amount(t.tax)}</dd>
          </div>
          <div className="co-total-row">
            <dt>Total paid ({order.currencyCode})</dt>
            <dd>{amount(t.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="co-fallback-actions">
        <Link to="/account" className="co-btn">
          View your orders
        </Link>
        <Link to="/shop-all" className="co-btn is-secondary">
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Order summary (BigCommerce's amounts for the current checkout — same rules as the bag page)

function OrderSummary({ cartSummary, delivery, cartBusy, locked }) {
  const { totals, discounts, needsDelivery } = delivery;
  return (
    <aside className="cart-summary co-summary" aria-labelledby="co-summary">
      <h2 id="co-summary" className="cart-summary-h2">
        <ShoppingBag size={20} className="is-olive" />
        <span>Order Summary</span>
      </h2>
      <ul className="co-items">
        {cartSummary.lines.map((line) => (
          <li key={line.lineId} className="co-item">
            <SafeImage src={line.image} alt={line.name} wrapperClassName="co-item-img" />
            <div className="co-item-body">
              <p className="co-strong">{line.name}</p>
              {line.options.map((o) => (
                <p key={o.name} className="co-item-opt">
                  {o.name}: <span>{o.value}</span>
                </p>
              ))}
              <p className="co-item-opt">
                Qty {line.qty} · {formatPrice(line.price)} each
              </p>
            </div>
            <p className="co-strong tabular-price">{formatPrice(line.total)}</p>
          </li>
        ))}
      </ul>
      {!locked && <PromoCode delivery={delivery} cartBusy={cartBusy} />}
      <dl className="cart-summary-dl">
        <div>
          <dt>Subtotal</dt>
          <dd className="tabular-price">{formatPrice(totals ? totals.subtotal : discounts?.subtotal ?? cartSummary.subtotal)}</dd>
        </div>
        <div>
          <dt>Delivery</dt>
          {totals ? (
            <dd className="tabular-price">{totals.delivery === 0 ? 'Free' : formatPrice(totals.delivery)}</dd>
          ) : (
            <dd className="is-muted">{needsDelivery ? 'Choose a delivery option' : 'Not required'}</dd>
          )}
        </div>
        {totals?.handling > 0 && (
          <div>
            <dt>Handling</dt>
            <dd className="tabular-price">{formatPrice(totals.handling)}</dd>
          </div>
        )}
        {discounts?.automatic > 0 && (
          <div>
            <dt>Promotions</dt>
            <dd className="tabular-price is-discount">−{formatPrice(discounts.automatic)}</dd>
          </div>
        )}
        {discounts?.coupons.map((c) => (
          <div key={c.code}>
            <dt>Promo code ({c.code})</dt>
            {isDeliveryCoupon(c) ? (
              <dd className="is-muted">Applied to delivery</dd>
            ) : (c.discountedAmount?.value ?? 0) > 0 && c.status !== 'STAGED' ? (
              <dd className="tabular-price is-discount">−{formatPrice(c.discountedAmount.value)}</dd>
            ) : (
              <dd className="is-muted">Not yet applicable</dd>
            )}
          </div>
        ))}
        {totals ? (
          totals.taxes.length > 0 ? (
            totals.taxes.map((t) => (
              <div key={t.name}>
                <dt>{t.name}</dt>
                <dd className="tabular-price">{formatPrice(t.amount.value)}</dd>
              </div>
            ))
          ) : (
            <div>
              <dt>Taxes</dt>
              <dd className="tabular-price">
                {cartSummary.isTaxIncluded ? `Included (${formatPrice(totals.taxTotal)})` : formatPrice(totals.taxTotal)}
              </dd>
            </div>
          )
        ) : (
          <div>
            <dt>Taxes</dt>
            <dd className="is-muted">Calculated for your delivery address</dd>
          </div>
        )}
      </dl>
      <div className={`cart-summary-total${totals ? '' : ' is-pending'}`} aria-live="polite">
        <span>Total ({totals?.currencyCode || cartSummary.currency || 'CAD'})</span>
        {totals ? (
          <span className="cart-summary-amount tabular-price">{formatPrice(totals.grandTotal)}</span>
        ) : (
          <span className="cart-summary-pending">{needsDelivery ? 'Choose delivery to see your total' : 'Shown at payment'}</span>
        )}
      </div>
      <div className="cart-trust">
        <ShieldCheck size={16} className="is-olive cart-trust-icon" />
        <p>
          Delivery charges and taxes are calculated by our store for your address. Payments are processed securely by
          Moneris. Need help? Call <strong>{BUSINESS_INFO.phone}</strong>.
        </p>
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------------------------

export default function CheckoutPage() {
  const { cartId, cartSummary, cartLoading, cartBusy, customer, clearCompletedCart } = useStore();
  const delivery = useDeliveryQuote();
  const { totals } = delivery;
  const details = useCheckoutDetails();
  const { contact, setContact, billingSame, setBillingSame, billing, setBilling } = details;
  const navigate = useNavigate();

  // details → starting → payment → verifying → complete | recovery
  const [stage, setStage] = useState('details');
  const [confirmation, setConfirmation] = useState(() => readJson(sessionStorage, CONFIRMATION_KEY));
  const [notice, setNotice] = useState(null); // { kind, text }
  const [recovery, setRecovery] = useState(null);
  const [payment, setPayment] = useState(null); // { cartId, orderId, amount, currencyCode, environment, tokenization }
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(null);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [cvvHelpOpen, setCvvHelpOpen] = useState(false);
  const [billingErrors, setBillingErrors] = useState({});
  const [countries, setCountries] = useState([]);
  // Which Details card is open for editing.
  const [editingContact, setEditingContact] = useState(false); // unsaved edits in the contact card
  const [contactCheck, setContactCheck] = useState(0); // bumped to show contact errors
  const [editingAddress, setEditingAddress] = useState(false);
  const [changingOption, setChangingOption] = useState(false);
  const iframeRef = useRef(null);
  const tokenWaitRef = useRef(null); // the pending "tokenize" request: { resolve, timer }
  const busyRef = useRef(false);
  const reconciledRef = useRef(false);
  const topRef = useRef(null);

  const signedIn = Boolean(customer);
  const waitingForCustomer = !customer && Boolean(bc.getCustomerToken());
  const hasItems = cartSummary.lines.length > 0;
  const deliveryAddress = delivery.address;
  const needsDelivery = delivery.needsDelivery;
  const sameAvailable = needsDelivery && Boolean(deliveryAddress);
  const useSame = billingSame && sameAvailable;
  const contactValid = Object.keys(validateContact(contact)).length === 0;
  const recipientReady = !needsDelivery || hasRecipient(deliveryAddress);
  const deliveryReady = delivery.canCheckout && recipientReady && (!needsDelivery || Boolean(totals));

  useEffect(() => {
    let cancelled = false;
    bc.getCountries()
      .then((list) => !cancelled && setCountries(list))
      .catch(() => !cancelled && setCountries([]));
    return () => {
      cancelled = true;
    };
  }, []);

  // Warn before leaving while a submitted payment is being processed.
  useEffect(() => {
    if (stage !== 'verifying' && !paying) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [stage, paying]);

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const finishWith = useCallback(
    (order) => {
      writeJson(localStorage, PENDING_KEY, null);
      writeJson(sessionStorage, CONFIRMATION_KEY, order);
      clearOrderOnlyDetails();
      setConfirmation(order);
      setStage('complete');
      setPayment(null);
      clearCompletedCart(); // the bag became this order
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearCompletedCart],
  );

  /** Asks the server how this order's payment ended. Never shows success by itself. */
  const checkOrder = useCallback(
    async (attempt, { quiet = false } = {}) => {
      setStage('verifying');
      setNotice(null);
      try {
        const result = await bc.finalizePayment(attempt);
        if (result.status === 'complete' && result.order) {
          finishWith(result.order);
          return;
        }
        if (result.status === 'in_progress' || result.status === 'payment_unknown') {
          setRecovery({ ...attempt, kind: result.status === 'in_progress' ? 'in_progress' : 'unknown' });
          setStage('recovery');
          return;
        }
        // Not paid: nothing was charged. Keep the order so the next attempt reuses it.
        writeJson(localStorage, PENDING_KEY, { cartId: attempt.cartId, orderId: attempt.orderId });
        setStage('details');
        if (!quiet) setNotice({ kind: 'info', text: 'Your payment wasn’t completed, so you have not been charged. You can try again.' });
      } catch (e) {
        // Unknown outcome (network, timeout, server error): keep the attempt and let the shopper check again.
        setRecovery({ ...attempt, kind: 'unreachable', message: e.message });
        setStage('recovery');
      }
    },
    [finishWith],
  );

  // A payment submitted during an earlier visit (refresh, closed tab, crash): find out how it ended first.
  useEffect(() => {
    if (reconciledRef.current || cartLoading || waitingForCustomer || !signedIn) return;
    reconciledRef.current = true;
    const pending = readJson(localStorage, PENDING_KEY);
    if (pending?.submittedAt && pending.orderId && pending.cartId) checkOrder({ cartId: pending.cartId, orderId: pending.orderId }, { quiet: true });
  }, [cartLoading, waitingForCustomer, signedIn, checkOrder]);

  // Replies from the Moneris card form: accepted only from Moneris's origin and from our own iframe.
  useEffect(() => {
    if (stage !== 'payment' || !payment) return undefined;
    const onMessage = (event) => {
      if (event.origin !== payment.tokenization.origin) return;
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const waiting = tokenWaitRef.current;
      if (!waiting) return;
      tokenWaitRef.current = null;
      clearTimeout(waiting.timer);
      waiting.resolve(readTokenReply(event.data));
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (tokenWaitRef.current) clearTimeout(tokenWaitRef.current.timer);
      tokenWaitRef.current = null;
    };
  }, [stage, payment]);

  /** Asks the Moneris iframe to turn the typed card into a temporary token. */
  const requestToken = () =>
    new Promise((resolve) => {
      const frame = iframeRef.current?.contentWindow;
      if (!frame || !payment) {
        resolve({ error: 'The secure card form isn’t ready yet. Please wait a moment and try again.' });
        return;
      }
      const timer = setTimeout(() => {
        tokenWaitRef.current = null;
        resolve({ error: 'The secure card form didn’t respond. Please check your connection and try again — you have not been charged.' });
      }, TOKEN_TIMEOUT_MS);
      tokenWaitRef.current = { resolve, timer };
      frame.postMessage('tokenize', payment.tokenization.origin);
    });

  const payNow = async () => {
    if (busyRef.current || paying || !payment) return;
    busyRef.current = true;
    setPaying(true);
    setPayError(null);
    setNotice(null);
    const attempt = { cartId: payment.cartId, orderId: payment.orderId };
    try {
      const token = await requestToken();
      if (token.error) {
        setPayError(token.error);
        return;
      }
      // From here a charge may happen: remember it, so a refresh checks the result before anything else.
      writeJson(localStorage, PENDING_KEY, { ...attempt, submittedAt: Date.now() });
      setStage('verifying');
      let result;
      try {
        result = await bc.payWithToken({ ...attempt, dataKey: token.dataKey });
      } catch (e) {
        if (['PAYMENT_UNKNOWN', 'PAYMENT_IN_PROGRESS'].includes(e.code)) {
          setRecovery({ ...attempt, kind: e.code === 'PAYMENT_IN_PROGRESS' ? 'in_progress' : 'unknown' });
          setStage('recovery');
          return;
        }
        if (e.code === 'TIMEOUT' || e.code === 'NETWORK' || e.status >= 500) {
          setRecovery({ ...attempt, kind: 'unreachable', message: e.message });
          setStage('recovery');
          return;
        }
        // Refused before any charge (card token, total changed, bag changed…): nothing was charged.
        writeJson(localStorage, PENDING_KEY, attempt);
        if (e.code === 'CARD_TOKEN_INVALID') {
          setStage('payment');
          setPayError(e.message);
          return;
        }
        setPayment(null);
        setStage('details');
        setNotice({ kind: 'error', text: e.message });
        scrollTop();
        return;
      }
      if (result.status === 'complete' && result.order) {
        finishWith(result.order);
        return;
      }
      if (result.status === 'paid_unrecorded') {
        setRecovery({ ...attempt, reference: result.payment?.reference, kind: 'unrecorded' });
        setStage('recovery');
        return;
      }
      if (result.status === 'payment_unknown') {
        setRecovery({ ...attempt, kind: 'unknown' });
        setStage('recovery');
        return;
      }
      // Declined / not processed: nothing was charged — the shopper can correct the card and pay again.
      writeJson(localStorage, PENDING_KEY, attempt);
      setStage('payment');
      setPayError(result.message || 'Your payment didn’t go through, so you have not been charged. Please try again.');
    } finally {
      busyRef.current = false;
      setPaying(false);
    }
  };

  // ------------------------------------------------------------------- Details: editing
  // No usable delivery address / recipient yet: show the address form until it is confirmed.
  const showAddressForm = needsDelivery && (editingAddress || !deliveryAddress || !recipientReady || delivery.locationChanged);
  const showOptionList = changingOption || delivery.status === 'choose';

  // ------------------------------------------------------------------- continue to payment
  const country = countries.find((c) => c.code === billing.countryCode);
  const editing = editingContact || editingAddress || changingOption;
  const canPay =
    stage === 'details' && hasItems && contactValid && deliveryReady && !editing && !cartBusy && !delivery.couponBusy && !delivery.quoting;

  const startPaymentFlow = async () => {
    if (busyRef.current || !canPay) return;
    const errs = useSame ? {} : validateBilling(billing, country);
    setBillingErrors(errs);
    if (Object.keys(errs).length) {
      setNotice({ kind: 'error', text: 'Please check your billing address.' });
      return;
    }
    const state = (country?.statesOrProvinces ?? []).find((s) => s.abbreviation === billing.stateOrProvinceCode);
    const billingInput = useSame
      ? {
          address1: deliveryAddress.address1 || '',
          address2: deliveryAddress.address2 || '',
          city: deliveryAddress.city || '',
          stateOrProvince: deliveryAddress.stateOrProvince || '',
          stateOrProvinceCode: deliveryAddress.stateOrProvinceCode || '',
          countryCode: deliveryAddress.countryCode || 'CA',
          postalCode: deliveryAddress.postalCode || '',
        }
      : {
          ...billing,
          stateOrProvince: state?.name ?? billing.stateOrProvince,
          postalCode: billing.countryCode === 'CA' ? validateCanadianPostalCode(billing.postalCode).formatted : billing.postalCode,
        };

    busyRef.current = true;
    setStage('starting');
    setNotice(null);
    const pending = readJson(localStorage, PENDING_KEY);
    const sameBag = pending?.cartId === cartId;
    try {
      const result = await bc.startPayment({
        cartId,
        orderId: sameBag ? pending.orderId : null,
        contact,
        billing: billingInput,
      });
      // An earlier attempt for this bag had actually been paid: show that instead of charging again.
      if (result.status === 'complete' && result.order) {
        finishWith(result.order);
        return;
      }
      if (result.status !== 'ready' || !result.tokenization?.src) throw new Error('Secure payment couldn’t be prepared. Please try again.');
      writeJson(localStorage, PENDING_KEY, { cartId, orderId: result.orderId });
      setPayError(null);
      setFrameLoaded(false);
      setPayment({ ...result, cartId });
      setStage('payment');
      scrollTop();
    } catch (e) {
      setStage('details');
      if (e.fields) {
        setBillingErrors(e.fields);
        if (Object.keys(validateContact(contact)).length) setContactCheck((n) => n + 1);
      }
      if (e.code === 'NOT_CONFIGURED') {
        setNotice({
          kind: 'error',
          text: `${e.message}${import.meta.env.DEV && e.details?.missing ? ` (Dev: set ${e.details.missing.join(', ')} in .env.local and restart.)` : ''}`,
        });
      } else {
        setNotice({ kind: 'error', text: e.message });
      }
      scrollTop();
    } finally {
      busyRef.current = false;
    }
  };

  const backToDetails = () => {
    if (paying) return;
    setPayment(null);
    setPayError(null);
    setStage('details');
    scrollTop();
  };

  // ------------------------------------------------------------------- render
  if (stage === 'complete' && confirmation) {
    return (
      <Shell step={4} topRef={topRef}>
        <Confirmation order={confirmation} />
      </Shell>
    );
  }

  if (cartLoading || waitingForCustomer) {
    return (
      <div className="ltf co-page">
        <div className="co-wrap co-center">
          <Loader2 size={28} className="co-spin is-olive" aria-hidden="true" />
          <p className="co-muted">Preparing your secure checkout…</p>
        </div>
      </div>
    );
  }

  if (stage === 'verifying') {
    return (
      <Shell step={3} topRef={topRef}>
        <div className="co-card co-center">
          <Loader2 size={28} className="co-spin is-olive" aria-hidden="true" />
          <p className="co-strong">Processing your payment and confirming your order…</p>
          <p className="co-muted">Please don&rsquo;t close or refresh this page.</p>
        </div>
      </Shell>
    );
  }

  if (stage === 'recovery' && recovery) {
    return (
      <Shell step={3} topRef={topRef}>
        <Notice kind="error">
          {recovery.kind === 'unrecorded' ? (
            <>
              <p className="co-banner-title">Your payment was received, but we couldn&rsquo;t finish recording your order.</p>
              <p>
                <strong>Please don&rsquo;t pay again.</strong> Your payment is safe
                {recovery.reference ? (
                  <>
                    {' '}(payment reference <strong>{recovery.reference}</strong>, order #{recovery.orderId})
                  </>
                ) : null}
                . Try again below, or call <strong>{BUSINESS_INFO.phone}</strong> and we&rsquo;ll complete it for you.
              </p>
            </>
          ) : recovery.kind === 'in_progress' ? (
            <>
              <p className="co-banner-title">Your payment is still being processed.</p>
              <p>
                <strong>Please don&rsquo;t pay again.</strong> Check again in a moment to see the result (order #{recovery.orderId}).
              </p>
            </>
          ) : recovery.kind === 'unknown' ? (
            <>
              <p className="co-banner-title">We couldn&rsquo;t confirm the result of your payment.</p>
              <p>
                <strong>Please don&rsquo;t pay again.</strong> To protect you from being charged twice, we&rsquo;ve paused payment for
                order #{recovery.orderId} until we&rsquo;ve checked it with our payment provider. Please call{' '}
                <strong>{BUSINESS_INFO.phone}</strong> and we&rsquo;ll confirm your order.
              </p>
            </>
          ) : (
            <>
              <p className="co-banner-title">We couldn&rsquo;t confirm your payment yet.</p>
              <p>
                {recovery.message} Your payment may still have gone through, so please check again before paying again.
                If this continues, call <strong>{BUSINESS_INFO.phone}</strong> (order #{recovery.orderId}).
              </p>
            </>
          )}
        </Notice>
        <div className="co-fallback-actions">
          <button
            type="button"
            className="co-btn"
            onClick={() => checkOrder({ cartId: recovery.cartId, orderId: recovery.orderId })}
          >
            Check again
          </button>
          <Link to="/account" className="co-btn is-secondary">
            View your orders
          </Link>
        </div>
      </Shell>
    );
  }

  if (!cartId || !hasItems) {
    if (confirmation) {
      return (
        <Shell step={4} topRef={topRef}>
          <Confirmation order={confirmation} />
        </Shell>
      );
    }
    return (
      <div className="ltf co-page">
        <div className="co-wrap">
          <EmptyState
            title="Your Shopping Bag Is Empty"
            description="Add some fresh blooms to your bag before checking out."
            actionLabel="Shop Fresh Flowers"
            actionTo="/shop-all"
          />
        </div>
      </div>
    );
  }
  // Checkout is for signed-in customers: the bag page handles sign-in and brings them back.
  if (!signedIn) return <Navigate to="/cart" replace />;

  const locked = stage !== 'details';
  const step = stage === 'payment' ? 3 : 2;
  // Step navigation: back to the bag / details at any time before payment is submitted; forward to
  // Payment only when everything is valid (the same rule as the button). Confirmation is never a link.
  const stepActions =
    stage === 'starting'
      ? {}
      : stage === 'payment'
        ? { 1: { onClick: () => { backToDetails(); navigate('/cart'); } }, 2: { onClick: backToDetails } }
        : { 1: { to: '/cart' }, ...(canPay ? { 3: { onClick: startPaymentFlow } } : {}) };

  const payHint = !contactValid
    ? 'Add your contact details.'
    : needsDelivery && delivery.status === 'unavailable'
      ? DELIVERY_UNAVAILABLE_MESSAGE
      : needsDelivery && !delivery.canCheckout
        ? 'Confirm the delivery address and choose a delivery option.'
        : !recipientReady
          ? 'Add the recipient’s name and phone number.'
          : needsDelivery && !totals
            ? 'Calculating your total…'
            : editing
              ? 'Save or cancel your changes above to continue.'
              : null;

  return (
    <Shell step={step} actions={stepActions} topRef={topRef}>
      {notice && (
        <Notice kind={notice.kind}>
          <p>{notice.text}</p>
        </Notice>
      )}

      <div className="co-layout">
        <div className="co-main">
          {stage === 'payment' && payment ? (
            // ---------------------------------------------------------- Step 3: Payment
            <section className="co-card co-step-panel co-paycard" aria-labelledby="co-payment">
              <header className="co-paycard-head">
                <div className="co-paycard-heading">
                  <span className="co-paycard-icon" aria-hidden="true">
                    <Lock size={18} />
                  </span>
                  <div>
                    <h2 id="co-payment" className="co-paycard-title">
                      Secure payment
                    </h2>
                    <p className="co-paycard-sub">Pay by credit card, processed by Moneris.</p>
                  </div>
                </div>
                <CardBrands />
              </header>
              <dl className="co-pay-facts">
                <div>
                  <dt>Order</dt>
                  <dd>#{payment.orderId}</dd>
                </div>
                {delivery.selected && (
                  <div>
                    <dt>Delivery</dt>
                    <dd>
                      {delivery.selected.description}
                      {' · '}
                      {delivery.selected.cost.value === 0 ? 'Free' : formatPrice(delivery.selected.cost.value)}
                    </dd>
                  </div>
                )}
                <div className="co-pay-due">
                  <dt>Amount to pay</dt>
                  <dd className="co-pay-total">
                    {amount(payment.amount)} <span>{payment.currencyCode}</span>
                  </dd>
                </div>
              </dl>
              <div className="co-moneris-frame co-ht">
                {/* Moneris Hosted Tokenization: card number, expiry and CVV are typed into Moneris's own page. */}
                <iframe
                  ref={iframeRef}
                  key={payment.orderId}
                  title="Card details (secure Moneris form)"
                  src={payment.tokenization.src}
                  className="co-ht-frame"
                  referrerPolicy="origin"
                  onLoad={() => setFrameLoaded(true)}
                />
                {!frameLoaded && (
                  <p className="co-loading-inline co-ht-loading">
                    <Loader2 size={16} className="co-spin is-olive" aria-hidden="true" /> Loading the secure card form…
                  </p>
                )}
              </div>
              <div className="co-cvv-help">
                <button
                  type="button"
                  className="co-cvv-toggle"
                  aria-expanded={cvvHelpOpen}
                  aria-controls="co-cvv-help"
                  onClick={() => setCvvHelpOpen((open) => !open)}
                >
                  <Info size={14} aria-hidden="true" /> What&rsquo;s the security code?
                </button>
                {cvvHelpOpen && (
                  <p id="co-cvv-help" className="co-cvv-text">
                    The security code (CVV) is the 3-digit number on the back of your card, next to the signature strip.
                    On American Express cards it&rsquo;s the 4-digit number on the front.
                  </p>
                )}
              </div>
              {payError && <FieldError>{payError}</FieldError>}
              <button type="button" className="co-btn co-pay co-ht-pay" onClick={payNow} disabled={paying || !frameLoaded}>
                {paying ? <Loader2 size={17} className="co-spin" aria-hidden="true" /> : <Lock size={17} aria-hidden="true" />}
                {paying ? 'Processing…' : `Pay ${payment.currencyCode} ${amount(payment.amount)}`}
              </button>
              <div className="co-secure-info">
                <ShieldCheck size={18} className="is-olive" aria-hidden="true" />
                <div>
                  <p className="co-secure-title">Secured by Moneris</p>
                  <p className="co-secure-text">
                    Your card details are entered directly into Moneris&rsquo; secure payment form and never reach our
                    website. Your payment information is securely processed by Moneris. Your card is charged only once, for
                    the amount shown.
                  </p>
                </div>
              </div>
              <PrivacyConsent action="placing your order" className="co-privacy" />
              <button type="button" className="dlv-link co-edit" onClick={backToDetails} disabled={paying}>
                ← Back to details
              </button>
            </section>
          ) : (
            // ---------------------------------------------------------- Step 2: Details
            <div className="co-step-panel co-main">
              {/* Your contact details (the customer — the recipient is separate, below) */}
              <ContactCard
                className="co-card"
                idPrefix="co-contact"
                contact={contact}
                onSave={setContact}
                locked={locked}
                validateSignal={contactCheck}
                onEditingChange={setEditingContact}
              />

              {/* Delivery address + recipient */}
              {needsDelivery &&
                (showAddressForm ? (
                  <DeliveryCheck
                    key={editingAddress ? 'editing' : 'required'}
                    delivery={delivery}
                    recipient
                    locked={locked}
                    initialEditing={editingAddress}
                    onDone={editingAddress ? () => setEditingAddress(false) : undefined}
                    title="Delivery Address"
                  />
                ) : (
                  <SummaryCard
                    icon={MapPin}
                    title="Delivery Address"
                    id="co-address"
                    action={
                      !locked ? (
                        <button
                          type="button"
                          className="co-edit-btn"
                          onClick={() => {
                            setChangingOption(false);
                            setEditingAddress(true);
                          }}
                          disabled={delivery.quoting}
                        >
                          Change
                        </button>
                      ) : null
                    }
                  >
                    <dl className="co-contact-summary">
                      <div>
                        <dt>Recipient</dt>
                        <dd>{fullName(deliveryAddress)}</dd>
                      </div>
                      <div>
                        <dt>Recipient phone</dt>
                        <dd>{deliveryAddress.phone}</dd>
                      </div>
                      <div>
                        <dt>Address</dt>
                        <dd>
                          <AddressLines a={deliveryAddress} />
                        </dd>
                      </div>
                    </dl>
                  </SummaryCard>
                ))}

              {/* Delivery method */}
              {needsDelivery && !showAddressForm && (
                <SummaryCard
                  icon={Truck}
                  title="Delivery Method"
                  id="co-method"
                  editing={showOptionList}
                  action={
                    !locked && delivery.status === 'ready' && delivery.options.length > 1 && !changingOption ? (
                      <button type="button" className="co-edit-btn" onClick={() => setChangingOption(true)}>
                        Change
                      </button>
                    ) : null
                  }
                >
                  {delivery.status === 'checking' || delivery.status === 'loading' ? (
                    <p className="co-loading-inline">
                      <Loader2 size={16} className="co-spin is-olive" aria-hidden="true" /> Checking delivery options…
                    </p>
                  ) : delivery.status === 'unavailable' ? (
                    <p className="dlv-unavailable" role="alert">
                      <AlertCircle size={18} />
                      <span>
                        {DELIVERY_UNAVAILABLE_MESSAGE} Please check the address or{' '}
                        <button type="button" className="dlv-link" onClick={() => setEditingAddress(true)}>
                          change it
                        </button>
                        .
                      </span>
                    </p>
                  ) : showOptionList ? (
                    <>
                      <DeliveryOptions delivery={delivery} locked={locked} onSelected={() => setChangingOption(false)} />
                      {changingOption && delivery.status === 'ready' && (
                        <button type="button" className="dlv-link co-edit" onClick={() => setChangingOption(false)}>
                          Done
                        </button>
                      )}
                    </>
                  ) : delivery.selected ? (
                    <div className="co-method">
                      <div>
                        <p className="co-strong">{delivery.selected.description}</p>
                        {delivery.selected.transitTime && <p className="dlv-muted">{delivery.selected.transitTime}</p>}
                      </div>
                      <p className="dlv-option-cost tabular-price">
                        {delivery.selected.cost.value === 0 ? 'Free' : formatPrice(delivery.selected.cost.value)}
                      </p>
                    </div>
                  ) : null}
                  {delivery.error && <FieldError>{delivery.error}</FieldError>}
                </SummaryCard>
              )}

              {/* Billing */}
              <SummaryCard icon={CreditCard} title="Billing Address" id="co-billing">
                {sameAvailable && (
                  <label className="co-check">
                    <input
                      type="checkbox"
                      checked={billingSame}
                      disabled={locked}
                      onChange={(e) => setBillingSame(e.target.checked)}
                    />
                    <span>Same as the delivery address</span>
                  </label>
                )}
                {!useSame && (
                  <div className="dlv-grid co-grid-2">
                    <TextField
                      id="co-b-address1"
                      label="Street address"
                      autoComplete="billing address-line1"
                      value={billing.address1}
                      disabled={locked}
                      error={billingErrors.billingAddress1}
                      onChange={(e) => setBilling((b) => ({ ...b, address1: e.target.value }))}
                    />
                    <TextField
                      id="co-b-address2"
                      label="Apartment, suite, unit (optional)"
                      autoComplete="billing address-line2"
                      value={billing.address2}
                      disabled={locked}
                      onChange={(e) => setBilling((b) => ({ ...b, address2: e.target.value }))}
                    />
                    <TextField
                      id="co-b-city"
                      label="City"
                      autoComplete="billing address-level2"
                      value={billing.city}
                      disabled={locked}
                      error={billingErrors.billingCity}
                      onChange={(e) => setBilling((b) => ({ ...b, city: e.target.value }))}
                    />
                    <div className="dlv-field">
                      <label htmlFor="co-b-country" className="dlv-label">
                        Country
                      </label>
                      <Dropdown
                        id="co-b-country"
                        className={`dlv-input${billingErrors.billingCountry ? ' is-error' : ''}`}
                        value={billing.countryCode}
                        disabled={locked}
                        onChange={(e) =>
                          setBilling((b) => ({ ...b, countryCode: e.target.value, stateOrProvinceCode: '', stateOrProvince: '' }))
                        }
                        options={(countries.length ? countries : [{ code: 'CA', name: 'Canada' }]).map((c) => ({
                          value: c.code,
                          label: c.name,
                        }))}
                      />
                      <FieldError>{billingErrors.billingCountry}</FieldError>
                    </div>
                    {(country?.statesOrProvinces ?? []).length > 0 ? (
                      <div className="dlv-field">
                        <label htmlFor="co-b-state" className="dlv-label">
                          Province / State
                        </label>
                        <Dropdown
                          id="co-b-state"
                          className={`dlv-input${billingErrors.billingState ? ' is-error' : ''}`}
                          value={billing.stateOrProvinceCode}
                          disabled={locked}
                          onChange={(e) => setBilling((b) => ({ ...b, stateOrProvinceCode: e.target.value }))}
                          options={[
                            { value: '', label: 'Choose…' },
                            ...country.statesOrProvinces.map((s) => ({ value: s.abbreviation, label: s.name })),
                          ]}
                        />
                        <FieldError>{billingErrors.billingState}</FieldError>
                      </div>
                    ) : (
                      <TextField
                        id="co-b-state"
                        label="Province / State"
                        autoComplete="billing address-level1"
                        value={billing.stateOrProvince}
                        disabled={locked}
                        onChange={(e) => setBilling((b) => ({ ...b, stateOrProvince: e.target.value }))}
                      />
                    )}
                    <TextField
                      id="co-b-postal"
                      label="Postal code"
                      autoComplete="billing postal-code"
                      value={billing.postalCode}
                      disabled={locked}
                      error={billingErrors.billingPostalCode}
                      maxLength={billing.countryCode === 'CA' ? 7 : 12}
                      onChange={(e) =>
                        setBilling((b) => ({
                          ...b,
                          postalCode:
                            b.countryCode === 'CA' ? formatCanadianPostalInput(e.target.value) : e.target.value.toUpperCase(),
                        }))
                      }
                    />
                  </div>
                )}
              </SummaryCard>

              {/* Continue */}
              <div className="co-card co-continue">
                {stage === 'starting' ? (
                  <p className="co-loading-inline" aria-live="polite">
                    <Loader2 size={20} className="co-spin is-olive" aria-hidden="true" />
                    Preparing your order and secure payment…
                  </p>
                ) : (
                  <>
                    <button type="button" className="co-btn co-pay" onClick={startPaymentFlow} disabled={!canPay}>
                      <Lock size={15} aria-hidden="true" />
                      {totals ? `Continue to Payment · ${formatPrice(totals.grandTotal)}` : 'Continue to Payment'}
                    </button>
                    {payHint && <p className="dlv-gate-msg">{payHint}</p>}
                  </>
                )}
              </div>

              <div className="co-foot">
                <Link to="/cart" className="co-back">
                  <ArrowLeft size={15} aria-hidden="true" /> Back to Shopping Bag
                </Link>
              </div>
            </div>
          )}
        </div>

        <OrderSummary cartSummary={cartSummary} delivery={delivery} cartBusy={cartBusy} locked={locked} />
      </div>
    </Shell>
  );
}

function Shell({ step, actions, topRef, children }) {
  return (
    <div className="ltf co-page" ref={topRef}>
      <PageTitle title={step === 4 ? 'Order Confirmed' : 'Secure Checkout'} />
      <div className="co-wrap">
        <Breadcrumbs items={[{ label: 'Shopping Bag', to: '/cart' }, { label: 'Secure Checkout' }]} />
        <div className="co-head">
          <div>
            <h1 className="co-h1">{step === 4 ? 'Order Confirmed' : step === 3 ? 'Secure Payment' : 'Review Your Details'}</h1>
            <p className="co-sub">
              <Lock size={13} aria-hidden="true" /> Secure payment by Moneris · All prices in CAD ($)
            </p>
          </div>
          <CheckoutSteps current={step} actions={step === 4 ? {} : actions} />
        </div>
        <div key={step} className="co-step-fade">
          {children}
        </div>
      </div>
    </div>
  );
}
