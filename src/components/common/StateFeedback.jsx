import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronRight, Flower2, Heart, RefreshCw, X } from 'lucide-react';
import { useStoreEffects } from '../../store/StoreContext.jsx';

// Breadcrumbs, headings, empty / error states and toasts from the original site.

export function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="ltf sf-crumbs">
      <ol>
        <li>
          <Link to="/">Home</Link>
        </li>
        {items.map((item, idx) => (
          <li key={idx}>
            <ChevronRight size={14} className="sf-crumb-sep" />
            {item.to ? <Link to={item.to}>{item.label}</Link> : <span aria-current="page">{item.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'left' }) {
  return (
    <div className={`sf-heading${align === 'center' ? ' is-center' : ''}`}>
      {eyebrow && <p className="sf-eyebrow">{eyebrow}</p>}
      <h2 className="sf-title">{title}</h2>
      {subtitle && <p className="sf-subtitle">{subtitle}</p>}
    </div>
  );
}

export function EmptyState({
  title = 'No arrangements found',
  description = 'Try clearing your filters or browse our fresh seasonal flowers.',
  actionLabel = 'Browse All Flowers',
  actionTo = '/shop-all',
  children,
}) {
  return (
    <div className="ltf sf-panel is-empty">
      <div className="sf-panel-icon">
        <Flower2 size={24} />
      </div>
      <h2 className="sf-panel-title">{title}</h2>
      <p className="sf-panel-text">{description}</p>
      {children}
      {actionTo && (
        <Link to={actionTo} className="sf-panel-btn">
          <span>{actionLabel}</span>
          <ChevronRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function ErrorState({ onRetry, message }) {
  return (
    <div className="ltf sf-panel is-error" role="alert">
      <AlertCircle size={40} className="sf-panel-alert" />
      <h2 className="sf-panel-title">Something went wrong</h2>
      <p className="sf-panel-text is-tight">
        {message || 'We couldn’t load these floral arrangements right now. Please try again.'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="sf-panel-btn is-retry">
          <RefreshCw size={16} />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useStoreEffects();
  if (!toasts.length) return null;

  return (
    <div className="ltf sf-toasts" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`sf-toast animate-fade-up${toast.kind === 'error' ? ' is-error' : ''}`}
          role={toast.kind === 'error' ? 'alert' : 'status'}
        >
          {toast.kind === 'wishlist' ? (
            <Heart size={16} className="sf-toast-heart" />
          ) : toast.kind === 'error' ? (
            <AlertCircle size={16} className="sf-toast-icon" />
          ) : (
            <CheckCircle2 size={16} className="sf-toast-icon" />
          )}
          <p className="sf-toast-text">{toast.message}</p>
          {toast.link && (
            <Link to={toast.link.to} onClick={() => dismissToast(toast.id)} className="sf-toast-link">
              {toast.link.label}
            </Link>
          )}
          <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification" className="sf-toast-close">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
