import { Suspense, lazy } from 'react';
import { ProductListingSkeleton } from '../components/common/SkeletonLoader.jsx';
import { OCCASION_PAGES } from '../components/occasion/occasionConfig.js';
import { isOccasionRedesignEnabled } from '../config/websiteConfig.js';
import CategoryPage from './CategoryPage.jsx';
import NotFoundPage from './NotFoundPage.jsx';

// The redesigned page (and its stylesheet) is loaded only when an occasion's flag is on, so the
// legacy page never receives redesign code or CSS.
const OccasionRedesign = lazy(() => import('../components/occasion/OccasionRedesign.jsx'));

/**
 * Occasion routes (/birthday, /sympathy-funerals, /love-and-romance, /anniversary, /new-baby, /corporate).
 * Weddings have their own pages: see WeddingsPage.jsx.
 *
 * Source of truth: `websiteConfig.occasions[occasion]` via `isOccasionRedesignEnabled`.
 *  - false → the original listing, exactly what the generic `/:category` route renders for this
 *            path (same CategoryPage, same BigCommerce data, same layout).
 *  - true  → the redesigned occasion page for that occasion only.
 * Each flag is independent and does not touch the homepage theme.
 */
export default function OccasionLandingPage({ occasion }) {
  const config = OCCASION_PAGES[occasion];
  if (!config) return <NotFoundPage />;

  if (!isOccasionRedesignEnabled(occasion)) return <CategoryPage key={config.route} path={config.route} />;

  return (
    <Suspense fallback={<ProductListingSkeleton />}>
      <OccasionRedesign key={occasion} config={config} />
    </Suspense>
  );
}
