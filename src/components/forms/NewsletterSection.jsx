import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { subscribeNewsletter } from '../../api/bigcommerce.js';
import { MEDIA } from '../../data/media.js';
import { isEmail } from '../../utils/format.js';
import { markNewsletterSubscribed } from '../../utils/newsletter.js';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { PrivacyConsent } from '../common/PrivacyConsent.jsx';
import { SafeImage } from '../common/SafeImage.jsx';

// The site's only newsletter signup (homepage). Subscribes through BigCommerce's
// newsletter.subscribe mutation via subscribeNewsletter(); success is shown only when
// BigCommerce returns no errors.

export const MESSAGES = {
  success: 'Thank you for subscribing! Look out for a little bloom in your inbox soon.',
  already: 'This email is already subscribed to the Let’s Talk Flowers newsletter.',
  invalid: 'Please enter a valid email address (e.g. you@example.com).',
  failed: 'We couldn’t subscribe you right now. Please try again in a moment.',
};

/** Adds `is-visible` once the section scrolls into view (for the entrance animation). */
function useRevealOnScroll() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, visible];
}

export function NewsletterSection() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null); // { kind: 'success' | 'info' | 'error', text }
  const inFlight = useRef(false);
  const [sectionRef, visible] = useRevealOnScroll();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlight.current) return; // no duplicate submissions
    const value = email.trim();
    if (!isEmail(value)) {
      setMessage({ kind: 'error', text: MESSAGES.invalid });
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    setMessage(null);
    try {
      const result = await subscribeNewsletter(value);
      markNewsletterSubscribed(); // confirmed by BigCommerce (new or existing subscriber)
      if (result.alreadySubscribed) {
        // BigCommerce returned an "already subscribed" error: not a new subscription.
        setMessage({ kind: 'info', text: MESSAGES.already });
      } else {
        // errors: [] — subscription confirmed by BigCommerce.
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

  const MessageIcon = message?.kind === 'success' ? CheckCircle2 : message?.kind === 'info' ? Info : AlertCircle;

  return (
    <section ref={sectionRef} className="ltf nl-section" aria-labelledby="nl-title">
      <div className={`nl-card${visible ? ' is-visible' : ''}`}>
        <div className="nl-media">
          <SafeImage
            src={MEDIA.blushBouquet.src}
            webp={MEDIA.blushBouquet.webp}
            alt="Hand-tied bouquet of blush roses and peach ranunculus wrapped in pink paper with a silk ribbon"
            wrapperClassName="nl-media-img"
          />
          <span className="nl-media-caption">Fresh from our Danforth Ave studio</span>
        </div>

        <div className="nl-content">
          <div className="nl-logo">
            <BrandLogo compact />
          </div>
          <p className="nl-kicker">The Let&rsquo;s Talk Flowers Newsletter</p>
          <h2 id="nl-title" className="nl-title">
            A Little <em>Bloom</em> in Your Inbox
          </h2>
          <span className="nl-rule" aria-hidden="true" />
          <p className="nl-text">
            Be the first to discover our newest floral collections, seasonal arrangements, special launches and
            exclusive offers from Let&rsquo;s Talk Flowers.
          </p>

          <form onSubmit={handleSubmit} className="nl-form" noValidate aria-busy={submitting}>
            <label htmlFor="nl-email" className="nl-sr-only">
              Email address
            </label>
            <input
              id="nl-email"
              type="email"
              name="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (message?.kind !== 'success') setMessage(null);
              }}
              placeholder="Enter your email address"
              autoComplete="email"
              inputMode="email"
              disabled={submitting}
              aria-invalid={message?.kind === 'error' || undefined}
              aria-describedby="nl-feedback"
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

          <div id="nl-feedback" aria-live="polite">
            {message && (
              <p className={`nl-msg is-${message.kind}`} role={message.kind === 'error' ? 'alert' : 'status'}>
                <MessageIcon size={16} aria-hidden="true" />
                <span>{message.text}</span>
              </p>
            )}
          </div>

          <p className="nl-note">A little floral inspiration, delivered occasionally. Unsubscribe anytime.</p>
          <PrivacyConsent action="subscribing" className="nl-privacy" />
        </div>
      </div>
    </section>
  );
}
