import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Loader2, X } from 'lucide-react';
import { subscribeNewsletter } from '../../api/bigcommerce.js';
import { MEDIA } from '../../data/media.js';
import { isEmail } from '../../utils/format.js';
import { isNewsletterSubscribed, markNewsletterSubscribed } from '../../utils/newsletter.js';
import { PrivacyConsent } from '../common/PrivacyConsent.jsx';
import { SafeImage } from '../common/SafeImage.jsx';
import { MESSAGES } from './NewsletterSection.jsx';

// Global, timed newsletter popup (rendered once by App.jsx, so it survives route changes).
// - Appears 60s after the visitor first enters the site in this browser session; the start
//   time is kept in sessionStorage so navigation and reloads don't restart the timer.
// - Shown at most once per session; never again once subscribed (localStorage), including
//   via the homepage NewsletterSection.
// - Waits while another dialog (quick view, mobile menu, delivery modal…) is open.
// - Subscribes through the same BigCommerce subscribeNewsletter() as the homepage form.

const DELAY_MS = 60_000;
const MIN_DELAY_AFTER_LOAD_MS = 3_000; // never pop up straight away on page load
const RETRY_WHILE_BUSY_MS = 5_000;
const AUTO_CLOSE_AFTER_SUCCESS_MS = 4_000;
const SESSION_START_KEY = 'ltf_nl_popup_session_start';
const SESSION_SEEN_KEY = 'ltf_nl_popup_seen';

const readSession = (key) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeSession = (key, value) => {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* storage blocked */
  }
};

const shouldSkip = () => isNewsletterSubscribed() || readSession(SESSION_SEEN_KEY) === '1';

export function NewsletterPopup() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { kind: 'success' | 'info' | 'error', text }
  const inFlight = useRef(false);
  const inputRef = useRef(null);
  const dialogRef = useRef(null);

  // Session timer: starts once per visit, resumes (not restarts) after reloads.
  useEffect(() => {
    if (shouldSkip()) return undefined;

    let start = Number(readSession(SESSION_START_KEY));
    if (!start) {
      start = Date.now();
      writeSession(SESSION_START_KEY, String(start));
    }

    let timer;
    const attempt = () => {
      if (shouldSkip()) return;
      if (document.querySelector('[aria-modal="true"]')) {
        timer = window.setTimeout(attempt, RETRY_WHILE_BUSY_MS);
        return;
      }
      writeSession(SESSION_SEEN_KEY, '1'); // only one showing per session
      setOpen(true);
    };

    const remaining = Math.max(MIN_DELAY_AFTER_LOAD_MS, start + DELAY_MS - Date.now());
    timer = window.setTimeout(attempt, remaining);
    return () => window.clearTimeout(timer);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  // While open: Escape closes, page scroll is locked, focus moves in and is restored after.
  useEffect(() => {
    if (!open) return undefined;
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    inputRef.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      // Keep keyboard focus inside the dialog (it is modal).
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [
        ...dialogRef.current.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      ];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const inside = dialogRef.current.contains(document.activeElement);
      if (!inside || (e.shiftKey && document.activeElement === first)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
    };
  }, [open, close]);

  // After a confirmed subscription, close on its own after a moment.
  useEffect(() => {
    if (!open || message?.kind !== 'success') return undefined;
    const t = window.setTimeout(close, AUTO_CLOSE_AFTER_SUCCESS_MS);
    return () => window.clearTimeout(t);
  }, [open, message, close]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return;
    const value = email.trim();
    if (!isEmail(value)) {
      setMessage({ kind: 'error', text: MESSAGES.invalid });
      inputRef.current?.focus();
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    setMessage(null);
    try {
      const result = await subscribeNewsletter(value);
      markNewsletterSubscribed(); // BigCommerce confirmed (new or existing subscriber)
      if (result.alreadySubscribed) {
        setMessage({ kind: 'info', text: MESSAGES.already });
      } else {
        setMessage({ kind: 'success', text: MESSAGES.success });
        setEmail('');
      }
    } catch (err) {
      setMessage({ kind: 'error', text: err.message || MESSAGES.failed });
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  if (!open) return null;

  const done = message?.kind === 'success' || message?.kind === 'info';
  const MessageIcon = message?.kind === 'success' ? CheckCircle2 : message?.kind === 'info' ? Info : AlertCircle;

  return (
    <div className="ltf nlp-backdrop" onClick={close}>
      <div
        ref={dialogRef}
        className="nlp-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="nlp-title"
        aria-describedby="nlp-text"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" onClick={close} aria-label="Close newsletter signup" className="nlp-close">
          <X size={18} />
        </button>

        <div className="nlp-media">
          <SafeImage
            src={MEDIA.blushBouquet.src}
            webp={MEDIA.blushBouquet.webp}
            alt="Hand-tied bouquet of blush roses and peach ranunculus wrapped in pink paper with a silk ribbon"
            wrapperClassName="nlp-media-img"
            loading="eager"
          />
        </div>

        <div className="nlp-content">
          <p className="nl-kicker">The Let&rsquo;s Talk Flowers Newsletter</p>
          <h2 id="nlp-title" className="nlp-title">
            A Little <em>Bloom</em> in Your Inbox
          </h2>
          <span className="nl-rule" aria-hidden="true" />
          <p id="nlp-text" className="nlp-text">
            Subscribe to receive floral inspiration, exclusive offers and updates from Let&rsquo;s Talk Flowers.
          </p>

          {!done && (
            <form onSubmit={handleSubmit} className="nl-form nlp-form" noValidate aria-busy={submitting}>
              <label htmlFor="nlp-email" className="nl-sr-only">
                Email address
              </label>
              <input
                ref={inputRef}
                id="nlp-email"
                type="email"
                name="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (message) setMessage(null);
                }}
                placeholder="Enter your email address"
                autoComplete="email"
                inputMode="email"
                disabled={submitting}
                aria-invalid={message?.kind === 'error' || undefined}
                aria-describedby="nlp-feedback"
                className={`nl-input${message?.kind === 'error' ? ' is-error' : ''}`}
              />
              <button type="submit" disabled={submitting} className="nl-btn">
                {submitting ? (
                  <>
                    <Loader2 size={16} className="nl-spin" aria-hidden="true" />
                    <span>Subscribing…</span>
                  </>
                ) : (
                  <>
                    <span>Subscribe</span>
                    <ArrowRight size={16} className="nl-btn-arrow" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          )}

          <div id="nlp-feedback" aria-live="polite">
            {message && (
              <p className={`nl-msg is-${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>
                <MessageIcon size={16} aria-hidden="true" />
                <span>{message.text}</span>
              </p>
            )}
          </div>

          {done ? (
            <button type="button" onClick={close} className="nlp-done">
              Continue browsing
            </button>
          ) : (
            <>
              <p className="nl-note">A little floral inspiration, delivered occasionally. Unsubscribe anytime.</p>
              <PrivacyConsent action="subscribing" className="nl-privacy" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
