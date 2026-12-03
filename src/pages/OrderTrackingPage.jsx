import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ExternalLink, Loader2, MapPin, Package, Truck, XCircle } from 'lucide-react';
import { getCustomerOrderDetails, getCustomerOrdersWithTracking, getCustomerToken } from '../api/bigcommerce.js';
import { PageTitle } from '../components/Common.jsx';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { Breadcrumbs, ErrorState } from '../components/common/StateFeedback.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { useStore } from '../store/StoreContext.jsx';
import { formatPrice } from '../utils/format.js';
import { describeOrder, formatOrderDate } from '../utils/orderTracking.js';
import { useAsync } from '../utils/useAsync.js';
import '../styles/orders.css';

// Order tracking for signed-in customers — the same journey as the live site (Account › Orders),
// with BigCommerce's real status, shipments, carrier and tracking. Orders are read only through the
// customer's own session (customer.orders), so nobody can see another customer's order.

function useSignedInState() {
  const { customer } = useStore();
  const pending = !customer && Boolean(getCustomerToken()); // saved session still loading
  return { customer, pending };
}

function Shell({ title, crumbs, children }) {
  return (
    <div className="ltf ot-page animate-fade-up">
      <PageTitle title={title} />
      <div className="ot-wrap">
        <Breadcrumbs items={crumbs} />
        {children}
      </div>
    </div>
  );
}

function Loading({ label }) {
  return (
    <div className="ot-center" aria-live="polite">
      <Loader2 size={26} className="ot-spin is-olive" aria-hidden="true" />
      <p className="ot-muted">{label}</p>
    </div>
  );
}

function SignInPrompt() {
  return (
    <div className="ot-panel ot-center">
      <Package size={26} className="is-olive" aria-hidden="true" />
      <h1 className="ot-h1">Track Your Order</h1>
      <p className="ot-muted">Sign in to your account to see your orders and their delivery status.</p>
      <Link to="/account" className="ot-btn">
        Sign In to Track Orders
      </Link>
      <p className="ot-help">
        Questions about a delivery? Call <strong>{BUSINESS_INFO.phone}</strong>.
      </p>
    </div>
  );
}

function Progress({ info }) {
  if (info.closed) {
    return (
      <div className="ot-closed" role="status">
        <XCircle size={18} aria-hidden="true" /> {info.statusLabel}
      </div>
    );
  }
  return (
    <ol className="ot-steps" aria-label="Order progress">
      {info.steps.map((label, i) => (
        <li key={label} className={`ot-step${i < info.step ? ' is-done' : ''}${i === info.step ? ' is-current' : ''}`}>
          <span className="ot-step-dot" aria-hidden="true">
            {i < info.step ? <CheckCircle2 size={14} /> : i + 1}
          </span>
          <span className="ot-step-label">{label}</span>
          {i === info.step && <span className="sr-only"> (current step)</span>}
        </li>
      ))}
    </ol>
  );
}

function Shipments({ info }) {
  if (info.shipments.length === 0) return null;
  return (
    <div className="ot-shipments">
      {info.shipments.map((s) => (
        <div key={s.id} className="ot-shipment">
          <Truck size={18} className="is-olive" aria-hidden="true" />
          <div>
            <p className="ot-shipment-title">
              {s.shippedAt ? `Shipped ${formatOrderDate(s.shippedAt)}` : 'Shipped'}
              {s.provider && ` · ${s.provider}`}
              {s.method && s.method !== s.provider && ` · ${s.method}`}
            </p>
            {s.trackingNumber && (
              <p className="ot-shipment-num">
                Tracking number: <span className="tabular-price">{s.trackingNumber}</span>
              </p>
            )}
            {s.trackingUrl && (
              <a href={s.trackingUrl} target="_blank" rel="noopener noreferrer" className="ot-track-link">
                Track this delivery <ExternalLink size={13} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function OrderSummaryCard({ order }) {
  const info = describeOrder(order);
  return (
    <article className="ot-card">
      <header className="ot-card-head">
        <div>
          <h2 className="ot-card-title">Order #{order.entityId}</h2>
          <p className="ot-muted">
            Placed {formatOrderDate(order.orderedAt?.utc)} · {order.totalProductQuantity}{' '}
            {order.totalProductQuantity === 1 ? 'item' : 'items'} · {formatPrice(order.totalIncTax?.value ?? 0)}
          </p>
        </div>
        <span className={`ot-badge${info.closed ? ' is-closed' : ''}`}>{info.statusLabel}</span>
      </header>
      <Progress info={info} />
      <p className="ot-message">{info.message}</p>
      <Shipments info={info} />
      <Link to={`/account/orders/${order.entityId}`} className="ot-details-link">
        View order details →
      </Link>
    </article>
  );
}

/** /order-tracking — the signed-in customer's orders with live status and tracking. */
export function OrderTrackingPage() {
  const { customer, pending } = useSignedInState();
  const orders = useAsync(() => (customer ? getCustomerOrdersWithTracking(20) : Promise.resolve(null)), [customer?.entityId]);
  const crumbs = [{ label: 'Account', to: '/account' }, { label: 'Track Orders' }];

  if (pending) return <Shell title="Track Orders" crumbs={crumbs}><Loading label="Loading your orders…" /></Shell>;
  if (!customer) return <Shell title="Track Orders" crumbs={crumbs}><SignInPrompt /></Shell>;

  return (
    <Shell title="Track Orders" crumbs={crumbs}>
      <div className="ot-head">
        <h1 className="ot-h1">Track Your Orders</h1>
        <p className="ot-muted">Live status from our store for {customer.email}.</p>
      </div>
      {orders.loading && !orders.data ? (
        <Loading label="Loading your orders…" />
      ) : orders.error ? (
        <ErrorState onRetry={orders.retry} message="We couldn’t load your orders right now. Please try again." />
      ) : !orders.data || orders.data.length === 0 ? (
        <div className="ot-panel ot-center">
          <Package size={24} className="is-olive" aria-hidden="true" />
          <p className="ot-muted">You haven’t placed any orders yet.</p>
          <Link to="/shop-all" className="ot-btn">
            Shop Fresh Flowers
          </Link>
        </div>
      ) : (
        <div className="ot-list">
          {orders.data.map((o) => (
            <OrderSummaryCard key={o.entityId} order={o} />
          ))}
        </div>
      )}
    </Shell>
  );
}

/** /account/orders/:orderId — one of the signed-in customer's orders in full. */
export function OrderDetailPage() {
  const { orderId } = useParams();
  const { customer, pending } = useSignedInState();
  const validId = /^\d+$/.test(orderId || '');
  const order = useAsync(
    () => (customer && validId ? getCustomerOrderDetails(orderId) : Promise.resolve(null)),
    [customer?.entityId, orderId],
  );
  const crumbs = [
    { label: 'Account', to: '/account' },
    { label: 'Track Orders', to: '/order-tracking' },
    { label: validId ? `Order #${orderId}` : 'Order' },
  ];
  const title = validId ? `Order #${orderId}` : 'Order';

  if (pending) return <Shell title={title} crumbs={crumbs}><Loading label="Loading your order…" /></Shell>;
  if (!customer) return <Shell title={title} crumbs={crumbs}><SignInPrompt /></Shell>;
  if (order.loading && !order.data) return <Shell title={title} crumbs={crumbs}><Loading label="Loading your order…" /></Shell>;
  if (order.error) {
    return (
      <Shell title={title} crumbs={crumbs}>
        <ErrorState onRetry={order.retry} message="We couldn’t load this order right now. Please try again." />
      </Shell>
    );
  }
  if (!order.data) {
    return (
      <Shell title={title} crumbs={crumbs}>
        <div className="ot-panel ot-center">
          <Package size={24} className="is-olive" aria-hidden="true" />
          <h1 className="ot-h1">Order not found</h1>
          <p className="ot-muted">We couldn’t find this order in your account.</p>
          <Link to="/order-tracking" className="ot-btn">
            See Your Orders
          </Link>
        </div>
      </Shell>
    );
  }

  const o = order.data;
  const info = describeOrder(o);
  return (
    <Shell title={title} crumbs={crumbs}>
      <Link to="/order-tracking" className="ot-back">
        <ArrowLeft size={15} aria-hidden="true" /> All orders
      </Link>
      <article className="ot-card is-detail">
        <header className="ot-card-head">
          <div>
            <h1 className="ot-h1">Order #{o.entityId}</h1>
            <p className="ot-muted">Placed {formatOrderDate(o.orderedAt?.utc)}</p>
          </div>
          <span className={`ot-badge${info.closed ? ' is-closed' : ''}`}>{info.statusLabel}</span>
        </header>
        <Progress info={info} />
        <p className="ot-message">{info.message}</p>
        <Shipments info={info} />
      </article>

      <div className="ot-detail-grid">
        <section className="ot-card">
          {info.consignments.map((c) => (
            <div key={c.id} className="ot-consignment">
              {c.address && (
                <div className="ot-address">
                  <MapPin size={16} className="is-olive" aria-hidden="true" />
                  <div>
                    <p className="ot-label">Delivering to</p>
                    <p>
                      {[c.address.firstName, c.address.lastName].filter(Boolean).join(' ')}
                      {c.address.company && `, ${c.address.company}`}
                    </p>
                    <p>{[c.address.address1, c.address.address2].filter(Boolean).join(', ')}</p>
                    <p>{[c.address.city, c.address.stateOrProvince, c.address.postalCode].filter(Boolean).join(', ')}</p>
                    {c.methodName && <p className="ot-muted">{c.methodName}</p>}
                  </div>
                </div>
              )}
              <ul className="ot-items">
                {c.items.map((item) => (
                  <li key={item.entityId} className="ot-item">
                    {item.image?.url && (
                      <SafeImage src={item.image.url} alt={item.image.altText || item.name} wrapperClassName="ot-item-img" />
                    )}
                    <div className="ot-item-body">
                      <p className="ot-item-name">
                        {item.name} <span className="ot-muted">× {item.quantity}</span>
                      </p>
                      {(item.productOptions ?? []).map((opt) => (
                        <p key={opt.name} className="ot-item-opt">
                          {opt.name}: {opt.value}
                        </p>
                      ))}
                    </div>
                    {item.subTotalSalePrice && (
                      <p className="tabular-price ot-item-price">{formatPrice(item.subTotalSalePrice.value)}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <aside className="ot-card ot-totals">
          <h2 className="ot-card-title">Order Total</h2>
          <dl>
            <div>
              <dt>Subtotal</dt>
              <dd className="tabular-price">{formatPrice(o.subTotal?.value ?? 0)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd className="tabular-price">{formatPrice(o.shippingCostTotal?.value ?? 0)}</dd>
            </div>
            {o.handlingCostTotal?.value > 0 && (
              <div>
                <dt>Handling</dt>
                <dd className="tabular-price">{formatPrice(o.handlingCostTotal.value)}</dd>
              </div>
            )}
            <div>
              <dt>Taxes{o.isTaxIncluded ? ' (included)' : ''}</dt>
              <dd className="tabular-price">{formatPrice(o.taxTotal?.value ?? 0)}</dd>
            </div>
            <div className="is-total">
              <dt>Total ({o.totalIncTax?.currencyCode || 'CAD'})</dt>
              <dd className="tabular-price">{formatPrice(o.totalIncTax?.value ?? 0)}</dd>
            </div>
          </dl>
          <p className="ot-help">
            Questions about this order? Call <strong>{BUSINESS_INFO.phone}</strong>.
          </p>
        </aside>
      </div>
    </Shell>
  );
}

export default OrderTrackingPage;
