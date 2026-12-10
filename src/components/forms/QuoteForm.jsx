import { useRef, useState } from 'react';
import { CheckCircle2, Info, Loader2, Sparkles } from 'lucide-react';
import { submitQuoteRequest } from '../../api/bigcommerce.js';
import { BUSINESS_INFO } from '../../data/site.js';
import { isEmail } from '../../utils/format.js';
import { Dropdown } from '../common/Dropdown.jsx';
import { PrivacyConsent } from '../common/PrivacyConsent.jsx';

// Same options, order and values as the original <select>s (value = option text).
const toOptions = (labels) => labels.map((label) => ({ value: label, label }));
const EVENT_TYPE_OPTIONS = toOptions([
  'Wedding / Engagement',
  'Hindu Wedding Mandap & Garlands',
  'Muslim Nikah / Walima Decor',
  'Corporate Christmas & Holiday Gifting',
  'Sympathy / Funeral Tribute',
  'Custom Bouquet Request',
]);
const BUDGET_OPTIONS = toOptions(['Under $500 CAD', '$500 – $1,500 CAD', '$1,500 – $5,000 CAD', '$5,000+ CAD (Full Event)']);

/**
 * Custom quote form (original design). Submitting sends the request through BigCommerce's
 * contact-form email (see submitQuoteRequest), which delivers it to the address configured on the
 * store's Contact Form page. "Sent" is shown only after BigCommerce accepts the request.
 */
export function QuoteForm({ compact = false }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    eventType: 'Wedding / Engagement',
    eventDate: '',
    budget: '$500 – $1,500 CAD',
    message: '',
  });
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const set = (key) => (e) => setForm((p) => ({ ...p, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return; // no duplicate submissions
    if (!form.name.trim() || !isEmail(form.email)) {
      setError('Please enter your name and a valid email address.');
      return;
    }
    inFlight.current = true;
    setError('');
    setStatus('sending');
    try {
      await submitQuoteRequest({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        eventType: form.eventType,
        eventDate: form.eventDate,
        budget: form.budget,
        message: form.message.trim(),
      });
      setStatus('sent');
    } catch (err) {
      setStatus('idle');
      setError(
        `We couldn’t send your request${err?.message ? `: ${err.message}` : '.'} Please try again, or email us at ${BUSINESS_INFO.email} or call ${BUSINESS_INFO.phone}.`,
      );
    } finally {
      inFlight.current = false;
    }
  };

  if (status === 'sent') {
    return (
      <div className="ltf qf-done animate-fade-up" role="status">
        <div className="qf-done-icon">
          <CheckCircle2 size={28} />
        </div>
        <h3 className="qf-done-title">Your quote request has been sent</h3>
        <p className="qf-done-text">
          Thank you, <strong>{form.name}</strong>. Our floral team has received your request and will reply to{' '}
          <strong>{form.email}</strong>. For anything urgent, call us at {BUSINESS_INFO.phone}.
        </p>
        <div className="qf-done-actions">
          <button
            type="button"
            onClick={() => {
              setStatus('idle');
              setForm((p) => ({ ...p, message: '' }));
            }}
            className="qf-done-btn"
          >
            Start a New Inquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`ltf qf-form${compact ? ' is-compact' : ''}`}>
      <div className="qf-grid">
        <div>
          <label className="qf-label" htmlFor="qf-name">
            Full Name <span className="qf-req">*</span>
          </label>
          <input id="qf-name" type="text" value={form.name} onChange={set('name')} placeholder="Your full name" className="qf-input" />
        </div>
        <div>
          <label className="qf-label" htmlFor="qf-email">
            Email Address <span className="qf-req">*</span>
          </label>
          <input id="qf-email" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" className="qf-input" />
        </div>
        <div>
          <label className="qf-label" htmlFor="qf-phone">
            Phone Number
          </label>
          <input id="qf-phone" type="tel" value={form.phone} onChange={set('phone')} placeholder="+1 (416) 555-0192" className="qf-input" />
        </div>
      </div>

      <div className="qf-grid">
        <div>
          <label className="qf-label" htmlFor="qf-type">
            Event / Service
          </label>
          <Dropdown
            id="qf-type"
            value={form.eventType}
            onChange={set('eventType')}
            className="qf-input is-select"
            options={EVENT_TYPE_OPTIONS}
          />
        </div>
        <div>
          <label className="qf-label" htmlFor="qf-date">
            Event Date
          </label>
          <input id="qf-date" type="date" value={form.eventDate} onChange={set('eventDate')} className="qf-input" />
        </div>
        <div>
          <label className="qf-label" htmlFor="qf-budget">
            Estimated Budget
          </label>
          <Dropdown
            id="qf-budget"
            value={form.budget}
            onChange={set('budget')}
            className="qf-input is-select"
            options={BUDGET_OPTIONS}
          />
        </div>
      </div>

      <div>
        <label className="qf-label" htmlFor="qf-msg">
          Colour Palette, Venue &amp; Floral Vision
        </label>
        <textarea
          id="qf-msg"
          rows={3}
          value={form.message}
          onChange={set('message')}
          placeholder="Tell us about your colours (pink, ivory, crimson, gold), venue in Toronto/GTA, and favourite blooms..."
          className="qf-input qf-textarea"
        />
      </div>

      {error && (
        <p className="qf-error" role="alert">
          {error}
        </p>
      )}

      <div className="qf-foot">
        <div className="qf-foot-notes">
          <p className="qf-note">
            <Info size={16} className="is-olive qf-note-icon" />
            <span>Complimentary consultations available at 803 Danforth Ave, Toronto.</span>
          </p>
          <PrivacyConsent action="sending this request" />
        </div>
        <button type="submit" className="qf-submit" disabled={status === 'sending'} aria-busy={status === 'sending'}>
          {status === 'sending' ? <Loader2 size={16} className="qf-spin" /> : <Sparkles size={16} />}
          <span>{status === 'sending' ? 'Sending Request…' : 'Request Custom Quote'}</span>
        </button>
      </div>
    </form>
  );
}
