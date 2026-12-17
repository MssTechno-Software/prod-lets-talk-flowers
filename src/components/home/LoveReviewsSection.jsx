import { Heart, Star } from 'lucide-react';
import { useHomeTheme } from '../../theme/HomeThemeProvider.jsx';
import { useReveal } from '../flower-gallery/useReveal.js';
import { safeReviewUrl } from '../../utils/reviewUrl.js';
import '../../styles/love-reviews.css';

/** Google's "G" mark, used only as attribution next to the review link. */
function GoogleMark() {
  return (
    <svg className="lrv-g" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.01-3.11Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.53 11.53 0 0 0 12 0 12 12 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}

/**
 * Homepage "Made with Love, Reviewed with Love" section: an invitation to review the shop on its
 * Google Business Profile. It shows no reviews or ratings (the stars are decoration only).
 * Colours follow the active homepage theme (default / christmas / newyear) via data-lrv-theme and
 * the --home-* variables from HomeThemeProvider.
 */
export function LoveReviewsSection() {
  const { name } = useHomeTheme();
  const [ref, visible] = useReveal();
  const reviewUrl = safeReviewUrl();

  return (
    <section className="lrv" data-lrv-theme={name} aria-labelledby="lrv-title">
      <div ref={ref} className={`lrv-card${visible ? ' is-visible' : ''}`}>
        <span className="lrv-heart" aria-hidden="true">
          <Heart size={20} strokeWidth={1.8} />
        </span>
        <h2 id="lrv-title" className="lrv-title">
          Made with Love, Reviewed with Love <span aria-hidden="true">❤️</span>
        </h2>
        <p className="lrv-text">Your kind words make our flowers even more special. Share your experience with us!</p>
        <div className="lrv-stars" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} size={16} strokeWidth={1.5} />
          ))}
        </div>
        {reviewUrl && (
          <>
            <a className="lrv-btn" href={reviewUrl} target="_blank" rel="noopener noreferrer">
              <span>Write a Google Review</span> <span aria-hidden="true">❤️</span>
              <span className="lrv-sr">(opens Google in a new tab)</span>
            </a>
            <p className="lrv-attr">
              <GoogleMark />
              <span>Reviews on Google</span>
            </p>
          </>
        )}
      </div>
    </section>
  );
}
