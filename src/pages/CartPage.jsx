import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, ShoppingBag, Trash2 } from 'lucide-react';
import { getCustomer, getCustomerToken } from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { CartWishlistSkeleton } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState } from '../components/common/StateFeedback.jsx';
import { CheckoutSteps } from '../components/shop/CheckoutSteps.jsx';
import { ContactCard } from '../components/shop/ContactFields.jsx';
import { DELIVERY_UNAVAILABLE_MESSAGE, DeliveryCheck } from '../components/shop/DeliveryCheck.jsx';
import { isDeliveryCoupon, PromoCode } from '../components/shop/PromoCode.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { useStore } from '../store/StoreContext.jsx';
import { hasRecipient, isContactValid, useCheckoutDetails } from '../store/useCheckoutDetails.js';
import { useDeliveryQuote } from '../store/useDeliveryQuote.js';
import { formatPrice } from '../utils/format.js';

// Shopping bag in the original design, backed by the real BigCommerce cart. Everything the order needs
// is entered here, once: the customer's contact details (useCheckoutDetails), the recipient + delivery
// address and the delivery option (saved on the BigCommerce checkout; BigCommerce decides availability
// and charges). The checkout page (/checkout) then only reviews them and takes payment with Moneris.
export default function CartPage() {
  const { cartSummary, cartLoading, cartBusy, updateQty, removeLine, customer } = useStore();
  const { lines, subtotal, isTaxIncluded, count } = cartSummary;
  const delivery = useDeliveryQuote();
  const { totals, discounts } = delivery;
  const navigate = useNavigate();
  const location = useLocation();
  const { contact, setContact } = useCheckoutDetails();
  const [contactCheck, setContactCheck] = useState(0); // bumped to show contact errors
  const [contactEditing, setContactEditing] = useState(false); // unsaved edits in the contact card
  const contactRef = useRef(null);

  // Everything needed before the Details step: delivery option chosen for the confirmed address (with
  // BigCommerce's current totals) and the recipient's details. Contact details are checked on click.
  const deliveryReady =
    delivery.canCheckout && (!delivery.needsDelivery || (hasRecipient(delivery.address) && Boolean(totals)));

  // Back from the sign-in page (see startCheckout): put the delivery choice back if this cart lost it
  // (signing in can move the bag to the customer's saved cart), then continue to checkout. If anything
  // needs the shopper's attention, stop and leave them on the bag page.
  const resume = location.state?.resumeCheckout ? location.state : null;
  const resumeTried = useRef({ address: false, option: false });
  useEffect(() => {
    if (!resume || !customer || cartLoading || cartBusy) return;
    const { status, options, selected, quoting } = delivery;
    if (status === 'loading' || quoting) return;
    const saved = resume.delivery ?? {};
    const stop = () => navigate(location.pathname, { replace: true, state: null });

    if (status === 'no-address' && saved.address && !resumeTried.current.address) {
      resumeTried.current.address = true;
      delivery.quote(saved.address);
      return;
    }
    const savedOption =
      saved.option &&
      (options.find((o) => o.entityId === saved.option.entityId) ??
        options.find((o) => o.description === saved.option.description && o.type === saved.option.type));
    if (saved.option && selected?.entityId !== savedOption?.entityId) {
      // Re-select the shopper's option; if it's gone or can't be selected, let them choose again.
      if (savedOption && !resumeTried.current.option) {
        resumeTried.current.option = true;
        delivery.selectOption(savedOption.entityId);
      } else {
        stop();
      }
      return;
    }
    stop();
    if (deliveryReady && isContactValid(contact)) navigate('/checkout');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume, customer, cartLoading, cartBusy, delivery.status, delivery.quoting, delivery.selected?.entityId]);

  if (cartLoading) return <CartWishlistSkeleton />;

  const deliveryCost = {
    'not-needed': 'Not required',
    loading: 'Checking…',
    checking: 'Checking…',
    'no-address': 'Enter your address',
    unavailable: 'Unavailable',
    choose: 'Choose an option',
  }[delivery.status];
  const checkoutBlocked = !deliveryReady;
  // Customers must be signed in to check out (no guest checkout). Signed-out shoppers go to the
  // existing sign-in page and come back here afterwards with their delivery choice.
  const startCheckout = async () => {
    if (!deliveryReady) return;
    if (!isContactValid(contact) || contactEditing) {
      setContactCheck((n) => n + 1);
      contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    // The customer may still be loading on first visit: confirm a saved session before redirecting.
    const signedIn = customer || (getCustomerToken() && (await getCustomer().catch(() => null)));
    if (signedIn) {
      navigate('/checkout'); // on-site checkout (CheckoutPage: BigCommerce order + Moneris payment)
      return;
    }
    const { address, selected } = delivery;
    navigate('/account', {
      state: {
        returnTo: '/cart',
        delivery: {
          address,
          option: selected && { entityId: selected.entityId, description: selected.description, type: selected.type },
        },
      },
    });
  };

  return (
    <div className="ltf cart-page">
      <div className="cart-wrap">
        <PageTitle title="Shopping Bag" />
        <Breadcrumbs items={[{ label: 'Shopping Bag & Checkout' }]} />

        {lines.length === 0 ? (
          <EmptyState
            title="Your Shopping Bag Is Empty"
            description="Fill it with fresh, hand-tied blooms from our Danforth Ave studio."
            actionLabel="Shop Fresh Flowers"
            actionTo="/shop-all"
          />
        ) : (
          <>
            <div className="cart-steps-bar">
              <div>
                <h1 className="cart-h1">Your Floral Shopping Bag</h1>
                <p className="cart-sub">
                  {count} {count === 1 ? "item" : "items"} · Handcrafted fresh at 803 Danforth Ave, Toronto · All prices in CAD ($)
                </p>
              </div>
              <CheckoutSteps current={1} actions={deliveryReady && !cartBusy ? { 2: { onClick: startCheckout } } : {}} />
            </div>

            <div className={`cart-layout${cartBusy ? ' is-busy' : ''}`}>
              <div className="cart-lines">
                {lines.map((line) => (
                  <div key={line.lineId} className="cart-line animate-fade-up">
                    <Link to={`/product/${line.slug}`} className="cart-thumb">
                      <SafeImage src={line.image} alt={line.name} loading="eager" wrapperClassName="cart-thumb-img" />
                    </Link>
                    <div className="cart-line-body">
                      <div className="cart-line-top">
                        <div>
                          <Link to={`/product/${line.slug}`} className="cart-line-name">
                            {line.name}
                          </Link>
                          <p className="cart-line-each">{formatPrice(line.price)} each</p>
                        </div>
                        <p className="cart-line-total tabular-price">{formatPrice(line.total)}</p>
                      </div>
                      {line.options.length > 0 && (
                        <div className="cart-line-opts">
                          {line.options.map((o) => (
                            <p key={o.name}>
                              {o.name}: <span>{o.value}</span>
                            </p>
                          ))}
                        </div>
                      )}
                      <div className="cart-line-actions">
                        <div className="cart-qty">
                          <button
                            type="button"
                            disabled={cartBusy || line.qty <= 1}
                            onClick={() => updateQty(line, line.qty - 1)}
                            aria-label={`Decrease quantity of ${line.name}`}
                          >
                            −
                          </button>
                          <span className="tabular-price">{line.qty}</span>
                          <button
                            type="button"
                            disabled={cartBusy}
                            onClick={() => updateQty(line, line.qty + 1)}
                            aria-label={`Increase quantity of ${line.name}`}
                          >
                            +
                          </button>
                        </div>
                        <button type="button" disabled={cartBusy} onClick={() => removeLine(line)} className="cart-remove">
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <ContactCard
                  className="dlv-card animate-fade-up"
                  idPrefix="cart-contact"
                  contact={contact}
                  onSave={setContact}
                  validateSignal={contactCheck}
                  onEditingChange={setContactEditing}
                  cardRef={contactRef}
                />

                <DeliveryCheck delivery={delivery} recipient title="Delivery Information" />

                <div className="cart-continue-row">
                  <Link to="/shop-all" className="cart-continue">
                    <ArrowLeft size={16} />
                    <span>Continue Shopping</span>
                  </Link>
                </div>
              </div>

              <aside className="cart-summary">
                <h2 className="cart-summary-h2">
                  <ShoppingBag size={20} className="is-olive" />
                  <span>Order Summary</span>
                </h2>
                <PromoCode delivery={delivery} cartBusy={cartBusy} />
                {/* Every amount here comes from BigCommerce. Delivery, taxes and the total are calculated by
                    BigCommerce for the confirmed delivery address (see useDeliveryQuote `totals`). */}
                <dl className="cart-summary-dl">
                  <div>
                    <dt>Subtotal</dt>
                    {/* BigCommerce's checkout subtotal (before order discounts and coupons, which are listed
                        below, as in BigCommerce's own checkout). cart.amount is only a fallback while the
                        checkout loads: it already has those discounts taken off, so none are listed then. */}
                    <dd className="tabular-price">
                      {formatPrice(totals ? totals.subtotal : discounts?.subtotal ?? subtotal)}
                    </dd>
                  </div>
                  <div>
                    <dt>Delivery</dt>
                    {totals ? (
                      <dd className="tabular-price">{totals.delivery === 0 ? 'Free' : formatPrice(totals.delivery)}</dd>
                    ) : (
                      <dd className="is-muted">{deliveryCost ?? 'Calculating…'}</dd>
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
                  {discounts?.coupons.map((c) => {
                    const amount = c.discountedAmount?.value ?? 0;
                    return (
                      <div key={c.code}>
                        <dt>Promo code ({c.code})</dt>
                        {isDeliveryCoupon(c) ? (
                          // Already taken off the delivery charge above — not subtracted twice.
                          <dd className="is-muted">Applied to delivery</dd>
                        ) : amount > 0 && c.status !== 'STAGED' ? (
                          <dd className="tabular-price is-discount">−{formatPrice(amount)}</dd>
                        ) : (
                          <dd className="is-muted">Not yet applicable</dd>
                        )}
                      </div>
                    );
                  })}
                  {totals ? (
                    totals.taxes.length > 1 ? (
                      totals.taxes.map((t) => (
                        <div key={t.name}>
                          <dt>{t.name}</dt>
                          <dd className="tabular-price">{formatPrice(t.amount.value)}</dd>
                        </div>
                      ))
                    ) : (
                      <div>
                        <dt>{totals.taxes[0]?.name && totals.taxes[0].name !== 'Tax' ? totals.taxes[0].name : 'Taxes'}</dt>
                        <dd className="tabular-price">
                          {isTaxIncluded ? `Included (${formatPrice(totals.taxTotal)})` : formatPrice(totals.taxTotal)}
                        </dd>
                      </div>
                    )
                  ) : (
                    <div>
                      <dt>Taxes</dt>
                      <dd className="is-muted">
                        {delivery.status === 'not-needed' ? 'Calculated at checkout' : 'Calculated for your delivery address'}
                      </dd>
                    </div>
                  )}
                </dl>
                <div className={`cart-summary-total${totals ? '' : ' is-pending'}`} aria-live="polite">
                  <span>Total (CAD)</span>
                  {totals ? (
                    <span className="cart-summary-amount tabular-price">{formatPrice(totals.grandTotal)}</span>
                  ) : (
                    <span className="cart-summary-pending">
                      {delivery.status === 'loading' || delivery.status === 'checking'
                        ? 'Calculating…'
                        : delivery.status === 'not-needed'
                          ? 'Shown at checkout'
                          : 'Confirm delivery to see your total'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={startCheckout}
                  disabled={cartBusy || checkoutBlocked}
                  className={`cart-checkout${checkoutBlocked && !cartBusy ? ' is-blocked' : ''}`}
                >
                  {cartBusy ? 'Please wait…' : 'Proceed to Secure Checkout'}
                </button>
                {checkoutBlocked && !cartBusy && (
                  <p className={`dlv-gate-msg${delivery.status === 'unavailable' ? ' is-error' : ''}`} role="status">
                    {delivery.status === 'unavailable'
                      ? DELIVERY_UNAVAILABLE_MESSAGE
                      : delivery.status === 'loading' || delivery.status === 'checking'
                        ? 'Checking delivery for your address…'
                        : delivery.canCheckout && delivery.needsDelivery && !hasRecipient(delivery.address)
                        ? 'Add the recipient’s name and phone number to continue.'
                        : delivery.canCheckout && !totals && delivery.needsDelivery
                          ? 'Calculating your total…'
                          : 'Confirm your delivery address and choose a delivery option to continue.'}
                  </p>
                )}
                <div className="cart-trust">
                  <ShieldCheck size={16} className="is-olive cart-trust-icon" />
                  <p>
                    Your details, delivery address and delivery option carry over to our secure checkout, where you
                    review them and pay securely with Moneris. Need rush same-day assistance? Call <strong>{BUSINESS_INFO.phone}</strong>.
                  </p>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
