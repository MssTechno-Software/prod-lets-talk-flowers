import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import '../../styles/checkout.css';

export const CHECKOUT_STEPS = ['Shopping Bag', 'Details', 'Payment', 'Confirmation'];

/**
 * Checkout progress (bag page + checkout page). `current` is 1–4. `actions[i]` makes step i+1 clickable:
 * { to } (a link) or { onClick }. A step without an action is shown but can't be selected — that is how
 * skipping ahead is prevented (the caller only offers actions for steps the shopper may go to).
 */
export function CheckoutSteps({ current, actions = {} }) {
  return (
    <nav aria-label="Checkout progress">
      <ol className="co-steps">
        {CHECKOUT_STEPS.map((label, i) => {
          const n = i + 1;
          const state = n < current ? 'is-done' : n === current ? 'is-active' : 'is-upcoming';
          const action = n === current ? null : actions[n];
          const content = (
            <>
              <span className="co-step-num" aria-hidden="true">
                {n < current ? <Check size={12} strokeWidth={3} /> : n}
              </span>
              <span className="co-step-label">{label}</span>
            </>
          );
          return (
            <li key={label} className={`co-step ${state}${action ? ' is-clickable' : ''}`} aria-current={n === current ? 'step' : undefined}>
              {action?.to ? (
                <Link to={action.to} className="co-step-btn">
                  {content}
                </Link>
              ) : action?.onClick ? (
                <button type="button" className="co-step-btn" onClick={action.onClick}>
                  {content}
                </button>
              ) : (
                <span className="co-step-btn" aria-disabled={n > current ? 'true' : undefined}>
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
