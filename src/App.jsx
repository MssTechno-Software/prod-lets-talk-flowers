import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FlyToIconOverlay } from './components/animations/FlyToIconOverlay.jsx';
import { ScrollToTop } from './components/Common.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { PageLoader } from './components/common/SkeletonLoader.jsx';
import { ToastContainer } from './components/common/StateFeedback.jsx';
import { NewsletterPopup } from './components/forms/NewsletterPopup.jsx';
import { SiteFooter } from './components/layout/SiteFooter.jsx';
import { SiteHeader } from './components/layout/SiteHeader.jsx';
import { ProductQuickViewModal } from './components/shop/ProductQuickViewModal.jsx';
import { Seo } from './seo/Seo.jsx';
import { isPrivatePath, privatePageMeta } from './seo/core.js';

// Pages are loaded on demand (as on the original site) to keep the first download small.
const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));
const CartPage = lazy(() => import('./pages/CartPage.jsx'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage.jsx'));
const OrderTrackingPage = lazy(() => import('./pages/OrderTrackingPage.jsx'));
const OrderDetailPage = lazy(() =>
  import('./pages/OrderTrackingPage.jsx').then((m) => ({ default: m.OrderDetailPage })),
);
const CategoryPage = lazy(() => import('./pages/CategoryPage.jsx'));
const EventsPage = lazy(() => import('./pages/EventsPage.jsx'));
const GiftCardsPage = lazy(() => import('./pages/GiftCardsPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const PolicyPage = lazy(() => import('./pages/PolicyPage.jsx'));
const ProductPage = lazy(() => import('./pages/ProductPage.jsx'));
const SearchPage = lazy(() => import('./pages/SearchPage.jsx'));
const WishlistPage = lazy(() => import('./pages/WishlistPage.jsx'));
const AboutPage = lazy(() => import('./pages/InfoPages.jsx').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const DeliveryPage = lazy(() => import('./pages/InfoPages.jsx').then((m) => ({ default: m.DeliveryPage })));
const BlogPage = lazy(() => import('./pages/BlogPage.jsx'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage.jsx'));
const FlowerGalleryPage = lazy(
  () => import('./pages/FlowerGalleryPage.jsx')
);
const OccasionLandingPage = lazy(() => import('./pages/OccasionLandingPage.jsx'));
const WeddingsPage = lazy(() => import('./pages/WeddingsPage.jsx'));
/** First-visit loader from the original site: shown until the page has loaded and painted. */
function useInitialBoot() {
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    let cancelled = false;
    const MIN_LOADER_MS = 2000;
    const minDelay = new Promise((resolve) => setTimeout(resolve, MIN_LOADER_MS));
    (async () => {
      try {
        if (document.readyState !== 'complete') {
          await new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
        }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await minDelay;
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return booting;
}

export default function App() {
  const booting = useInitialBoot();
  const { pathname } = useLocation();

  return (
    <div className="ltf-app">
      {booting && <PageLoader />}
      <ScrollToTop />
      {/* Cart, checkout, account, wishlist, order tracking and search results: kept out of search engines. */}
      {isPrivatePath(pathname) && <Seo meta={privatePageMeta(pathname)} />}
      <a href="#main" className="skip-link">Skip to content</a>
      <SiteHeader />
      <main id="main" className="ltf-main">
        {/* A crash in one page shows an error panel instead of a blank site; resets on navigation. */}
        <ErrorBoundary resetKey={pathname}>
        <Suspense
          fallback={
            <div className="ltf-page-fallback">
              <PageLoader />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product/:slug" element={<ProductPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/account/orders/:orderId" element={<OrderDetailPage />} />
            <Route path="/order-tracking" element={<OrderTrackingPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/gift-cards" element={<GiftCardsPage />} />
            <Route path="/about-us" element={<AboutPage />} />
            <Route path="/delivery-areas" element={<DeliveryPage />} />
            <Route path="/contact-us" element={<ContactPage />} />
            <Route
              path="/flower-gallery"
              element={<FlowerGalleryPage />}
            />
            <Route path="/policies/:slug" element={<PolicyPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/birthday" element={<OccasionLandingPage occasion="birthday" />} />
            <Route path="/weddings" element={<WeddingsPage />} />
            <Route path="/weddings/:experience" element={<WeddingsPage />} />
            <Route path="/sympathy-funerals" element={<OccasionLandingPage occasion="sympathy" />} />
            <Route path="/love-and-romance" element={<OccasionLandingPage occasion="romance" />} />
            <Route path="/anniversary" element={<OccasionLandingPage occasion="anniversary" />} />
            <Route path="/new-baby" element={<OccasionLandingPage occasion="newBaby" />} />
            <Route path="/corporate" element={<OccasionLandingPage occasion="corporate" />} />
            {/* Retired pages: old links and bookmarks go to the closest current page. */}
            <Route path="/thank-you" element={<Navigate to="/thanksgiving" replace />} />
            <Route path="/romance" element={<Navigate to="/love-and-romance" replace />} />
            <Route path="/valentines" element={<Navigate to="/love-and-romance" replace />} />
            <Route path="/congratulations" element={<Navigate to="/occasions" replace />} />
            {/* Category pages: /birthday, /occasions … and any other BigCommerce category URL */}
            <Route path="/:category" element={<CategoryPage />} />
            <Route path="/:category/:sub" element={<CategoryPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <SiteFooter />

      {/* Global overlays (as on the original site) */}
      <ProductQuickViewModal />
      <FlyToIconOverlay />
      <ToastContainer />
      <NewsletterPopup />
    </div>
  );
}
