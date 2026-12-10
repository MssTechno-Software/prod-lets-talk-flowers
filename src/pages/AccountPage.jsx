import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Heart, LogOut, Package, ShoppingBag, User } from 'lucide-react';
import { getCustomerOrders } from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { PrivacyConsent } from '../components/common/PrivacyConsent.jsx';
import { SkeletonBox } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, ErrorState } from '../components/common/StateFeedback.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { formatPrice, isEmail } from '../utils/format.js';
import { useAsync } from '../utils/useAsync.js';

// Original account card design, backed by real BigCommerce customer sign-in / registration.
// `onSignedIn` runs after a successful sign-in / registration (used to return to checkout).
function SignInForm({ onSignedIn }) {
  const { login, register, notify } = useStore();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (mode === 'register' && (!form.firstName.trim() || !form.lastName.trim())) return setError('Please enter your first and last name.');
    if (!isEmail(form.email)) return setError('Please enter a valid email address.');
    if (!form.password) return setError('Please enter your password.');
    if (mode === 'register' && form.password.length < 7) return setError('Password must be at least 7 characters and include letters and numbers.');
    setError('');
    setBusy(true);
    try {
      const customer =
        mode === 'register'
          ? await register({ ...form, firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim() })
          : await login(form.email.trim(), form.password);
      if (!customer) throw new Error('Email or password is incorrect.');
      notify(`Welcome, ${customer.firstName}!`);
      onSignedIn?.();
    } catch (err) {
      setError(/invalid|incorrect|credentials/i.test(err.message) ? 'Email or password is incorrect.' : err.message);
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const switchTo = (m) => {
    setMode(m);
    setError('');
  };

  return (
    <>
      <div className="acc-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => switchTo('login')} className={mode === 'login' ? 'is-active' : ''}>
          Sign In
        </button>
        <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchTo('register')} className={mode === 'register' ? 'is-active' : ''}>
          Create Account
        </button>
      </div>

      <form onSubmit={submit} noValidate className="acc-form">
        {mode === 'register' && (
          <div className="acc-grid">
            <div>
              <label className="qf-label" htmlFor="acc-first">First Name</label>
              <input id="acc-first" name="firstName" value={form.firstName} onChange={onChange} autoComplete="given-name" className="acc-input" />
            </div>
            <div>
              <label className="qf-label" htmlFor="acc-last">Last Name</label>
              <input id="acc-last" name="lastName" value={form.lastName} onChange={onChange} autoComplete="family-name" className="acc-input" />
            </div>
          </div>
        )}
        <div>
          <label className="qf-label" htmlFor="acc-email">Email Address</label>
          <input id="acc-email" name="email" type="email" value={form.email} onChange={onChange} placeholder="you@example.com" autoComplete="email" className="acc-input" />
        </div>
        <div>
          <label className="qf-label" htmlFor="acc-pass">Password</label>
          <input
            id="acc-pass"
            name="password"
            type="password"
            value={form.password}
            onChange={onChange}
            placeholder="••••••••"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            className="acc-input"
          />
        </div>
        {error && (
          <p className="qf-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="acc-submit">
          {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
        {mode === 'register' && <PrivacyConsent action="creating an account" className="acc-privacy" />}
      </form>
    </>
  );
}

function OrderHistory() {
  const orders = useAsync(() => getCustomerOrders(20), []);
  return (
    <section className="acc-orders">
      <h2 className="acc-h2">
        <Package size={18} className="is-olive" /> Order History
      </h2>
      {orders.loading && !orders.data ? (
        <div className="acc-orders-skel">
          <SkeletonBox className="sk-h10 sk-r12" style={{ width: '100%' }} />
          <SkeletonBox className="sk-h10 sk-r12" style={{ width: '100%' }} />
        </div>
      ) : orders.error ? (
        <ErrorState onRetry={orders.retry} />
      ) : orders.data.length === 0 ? (
        <p className="acc-muted">No orders yet.</p>
      ) : (
        <div className="acc-table-wrap">
          <table className="acc-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Items</th>
                <th>Status</th>
                <th>Total</th>
                <th>
                  <span className="sr-only">Tracking</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.data.map((o) => (
                <tr key={o.entityId}>
                  <td>#{o.entityId}</td>
                  <td>{new Date(o.orderedAt.utc).toLocaleDateString('en-CA')}</td>
                  <td>{o.totalProductQuantity}</td>
                  <td>{o.status.label}</td>
                  <td className="tabular-price">{formatPrice(o.totalIncTax.value)}</td>
                  <td>
                    <Link to={`/account/orders/${o.entityId}`} className="acc-track-link" aria-label={`Track order #${o.entityId}`}>
                      Track
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {orders.data?.length > 0 && (
        <Link to="/order-tracking" className="acc-track-all">
          Track all orders →
        </Link>
      )}
    </section>
  );
}

export default function AccountPage() {
  const { customer, logout, wishlist } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  // Sent here from "Proceed to Secure Checkout" (CartPage): go back and continue after signing in.
  const returnTo = location.state?.returnTo === '/cart' ? '/cart' : null;
  const returnToCheckout = returnTo
    ? () => navigate(returnTo, { replace: true, state: { resumeCheckout: true, delivery: location.state.delivery } })
    : undefined;

  return (
    <div className={`ltf acc-wrap${customer ? ' is-wide' : ''} animate-fade-up`}>
      <PageTitle title="Account" />
      <Breadcrumbs items={[{ label: 'Account' }]} />

      <div className="acc-card">
        <div className="acc-head">
          <div className="acc-head-icon">
            <User size={20} />
          </div>
          <div>
            <h1 className="acc-h1">{customer ? `Hello, ${customer.firstName}` : 'My Floral Account'}</h1>
            <p className="acc-head-sub">
              {customer
                ? customer.email
                : returnTo
                  ? 'Please sign in or create an account to continue to secure checkout'
                  : 'Save GTA addresses & track your floral orders'}
            </p>
          </div>
        </div>

        {!customer ? (
          <SignInForm onSignedIn={returnToCheckout} />
        ) : (
          <>
            <div className="acc-links">
              <Link to="/wishlist" className="acc-link">
                <Heart size={18} className="is-olive" />
                <strong>Wishlist</strong>
                <span>{wishlist.length} saved</span>
              </Link>
              <Link to="/cart" className="acc-link">
                <ShoppingBag size={18} className="is-olive" />
                <strong>Shopping Bag</strong>
                <span>Review &amp; checkout</span>
              </Link>
              <button type="button" onClick={logout} className="acc-link">
                <LogOut size={18} className="is-olive" />
                <strong>Sign Out</strong>
                <span>See you soon</span>
              </button>
            </div>
            <OrderHistory />
          </>
        )}
      </div>
    </div>
  );
}
