import { useId, useState } from 'react';
import { AlertCircle, CheckCircle2, Tag, X } from 'lucide-react';
import { formatPrice } from '../../utils/format.js';
import '../../styles/delivery.css';

// Promo code box for the shopping bag. Codes are the coupon codes created in BigCommerce
// (Marketing › Coupon Codes / Promotions). BigCommerce checks every code and calculates every
// discount; this component only sends the code and shows BigCommerce's result. The code is saved
// on the cart's checkout, so it carries over to the secure checkout.

/** Coupon types whose discount is taken off the delivery charge (already shown in "Delivery"). */
export const isDeliveryCoupon = (c) => c.couponType === 'FREE_SHIPPING' || c.couponType === 'SHIPPING_DISCOUNT';

const sameCode = (a, b) => a.trim().toUpperCase() === b.trim().toUpperCase();

/** Shopper-friendly wording for BigCommerce's refusal (falls back to BigCommerce's own message). */
export function couponErrorMessage(message = '') {
  const m = message.toLowerCase();
  if (/too many requests/.test(m)) return 'Too many attempts. Please wait a few minutes and try again.';
  if (/could not reach|internet connection/.test(m)) return message;
  if (/checkout does not exist|cart (was )?not found|bag has expired/.test(m)) {
    return 'Your shopping bag has expired. Please refresh the page and try again.';
  }
  if (/expired/.test(m)) return 'This promo code has expired.';
  if (/limit|maximum|already been used|been redeemed/.test(m)) return 'This promo code is no longer available — its usage limit has been reached.';
  if (/minimum|at least|spend/.test(m)) return message; // BigCommerce names the amount needed
  if (/not (valid|found|exist)|invalid|doesn.?t exist|incorrect|unknown|disabled|not enabled|not active/.test(m)) {
    return 'This promo code isn’t valid. Please check the code and try again.';
  }
  if (/eligible|applicable|can.?not be applied|can.?t be applied|couldn.?t be applied|does not apply|restricted/.test(m)) {
    return 'This promo code can’t be used with the items in your bag.';
  }
  return message && message.length <= 160 ? message : 'We couldn’t apply this promo code. Please check the code and try again.';
}

function successMessage(coupon) {
  const amount = coupon.discountedAmount?.value ?? 0;
  if (isDeliveryCoupon(coupon)) {
    return `Promo code ${coupon.code} applied — the delivery discount is included in your delivery charge once your delivery option is confirmed.`;
  }
  if (amount > 0 && coupon.status !== 'STAGED') return `Promo code ${coupon.code} applied — you save ${formatPrice(amount)}.`;
  return `Promo code ${coupon.code} added. The discount applies once your order meets the offer’s conditions.`;
}

function Message({ kind, children }) {
  const Icon = kind === 'error' ? AlertCircle : CheckCircle2;
  return (
    <p className={`ltf-modal-msg ${kind === 'error' ? 'is-error' : 'is-valid'}`} role={kind === 'error' ? 'alert' : 'status'}>
      <Icon size={14} />
      <span>{children}</span>
    </p>
  );
}

/**
 * @param {object} props
 * @param {object} props.delivery  useDeliveryQuote() result (discounts, applyCoupon, removeCoupon, …)
 * @param {boolean} props.cartBusy  a cart change is in progress
 */
export function PromoCode({ delivery, cartBusy }) {
  const { discounts, couponBusy, applyCoupon, removeCoupon } = delivery;
  const [code, setCode] = useState('');
  const [message, setMessage] = useState(null); // { kind: 'error' | 'success', text }
  const [pending, setPending] = useState(null); // 'apply' | code being removed
  const inputId = useId();
  const msgId = useId();

  const coupons = discounts?.coupons ?? [];
  // Wait for the checkout to load and for any delivery / cart update to finish, so the result shown
  // is always BigCommerce's latest.
  const blocked = !discounts || couponBusy || cartBusy || delivery.loading || delivery.quoting;

  const onApply = async (e) => {
    e.preventDefault();
    const value = code.trim();
    if (!value) {
      setMessage({ kind: 'error', text: 'Enter a promo code.' });
      return;
    }
    if (coupons.some((c) => sameCode(c.code, value))) {
      setMessage({ kind: 'error', text: 'This promo code is already applied.' });
      return;
    }
    setPending('apply');
    setMessage(null);
    try {
      const checkout = await applyCoupon(value);
      const applied = checkout?.coupons?.find((c) => sameCode(c.code, value));
      if (applied) {
        setCode('');
        setMessage({ kind: 'success', text: successMessage(applied) });
      } else {
        setMessage({ kind: 'error', text: 'This promo code couldn’t be applied to your order.' });
      }
    } catch (err) {
      setMessage({ kind: 'error', text: couponErrorMessage(err?.message) });
    } finally {
      setPending(null);
    }
  };

  const onRemove = async (couponCode) => {
    setPending(couponCode);
    setMessage(null);
    try {
      await removeCoupon(couponCode);
      setMessage({ kind: 'success', text: `Promo code ${couponCode} removed.` });
    } catch (err) {
      setMessage({ kind: 'error', text: couponErrorMessage(err?.message) });
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="promo">
      <form onSubmit={onApply} noValidate className="promo-form">
        <label htmlFor={inputId} className="dlv-label">
          Promo code
        </label>
        <div className="promo-row">
          <input
            id={inputId}
            type="text"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (message?.kind === 'error') setMessage(null);
            }}
            placeholder="Enter your code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={64}
            aria-invalid={message?.kind === 'error' || undefined}
            aria-describedby={message ? msgId : undefined}
            className={`dlv-input promo-input${message?.kind === 'error' ? ' is-error' : ''}`}
          />
          <button
            type="submit"
            disabled={blocked || pending !== null}
            aria-busy={pending === 'apply' || undefined}
            className="ltf-modal-submit promo-apply"
          >
            {pending === 'apply' ? 'Applying…' : 'Apply'}
          </button>
        </div>
      </form>

      {coupons.length > 0 && (
        <ul className="promo-list" aria-label="Applied promo codes">
          {coupons.map((c) => {
            const amount = c.discountedAmount?.value ?? 0;
            return (
              <li key={c.code} className="promo-chip">
                <Tag size={14} className="is-olive promo-chip-icon" aria-hidden="true" />
                <span className="promo-chip-body">
                  <span className="promo-chip-code">{c.code}</span>
                  <span className="promo-chip-note">
                    {isDeliveryCoupon(c)
                      ? 'Delivery discount'
                      : amount > 0 && c.status !== 'STAGED'
                        ? `−${formatPrice(amount)}`
                        : 'Applies when your order qualifies'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(c.code)}
                  disabled={blocked || pending !== null}
                  className="promo-remove"
                  aria-label={`Remove promo code ${c.code}`}
                >
                  {pending === c.code ? <span className="promo-remove-text">Removing…</span> : <X size={14} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {message && (
        <div id={msgId}>
          <Message kind={message.kind}>{message.text}</Message>
        </div>
      )}
    </div>
  );
}
