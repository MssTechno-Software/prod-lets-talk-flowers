import { Gift, Mail, Phone } from 'lucide-react';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { STATIC_PAGES, staticPageMeta } from '../seo/core.js';
import { BrandLogo } from '../components/common/BrandLogo.jsx';
import { Breadcrumbs } from '../components/common/StateFeedback.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { MEDIA } from '../data/media.js';

// Gift card page in the original design. Gift certificates are switched off in the BigCommerce
// store, so nothing is sold here: the page says so and offers to arrange a card by email / phone.
// When gift certificates are enabled (Settings › Gift Certificates), they can be sold through the cart.
export default function GiftCardsPage() {
  return (
    <div className="ltf pg-wrap is-gift animate-fade-up">
      <PageTitle title={STATIC_PAGES['/gift-cards'].title} />
      <Seo meta={staticPageMeta('/gift-cards')} />
      <Breadcrumbs items={[{ label: 'Floral Gift Cards' }]} />

      <div className="gc-grid">
        <div>
          <div className="gc-card">
            <picture>
              <source srcSet={MEDIA.pinkBouquet.webp} type="image/webp" />
              <img src={MEDIA.pinkBouquet.src} alt="" className="gc-card-bg" />
            </picture>
            <div className="gc-card-top">
              <BrandLogo compact />
              <Gift size={24} color="#EAE0B5" />
            </div>
            <div className="gc-card-bottom">
              <div>
                <p className="gc-card-kicker">Floral Gift Card</p>
                <p className="gc-card-for">For Someone Special</p>
              </div>
            </div>
          </div>
          <p className="gc-note">Redeemable in-store at 803 Danforth Ave, Toronto.</p>
        </div>

        <div className="gc-panel">
          <div>
            <h1 className="gc-h1">Floral Gift Cards</h1>
            <p className="gc-sub">Let them pick their favourite seasonal bouquet or Christmas centerpiece.</p>
          </div>
          <div className="gc-unavailable" role="status">
            <p className="gc-unavailable-title">Online gift cards are not available yet</p>
            <p>
              We can&rsquo;t sell gift cards through the online shop at the moment. Contact the studio and our team
              will arrange one for you.
            </p>
          </div>
          <div className="gc-actions">
            <a href={BUSINESS_INFO.emailHref} className="gc-btn">
              <Mail size={16} />
              <span>Email {BUSINESS_INFO.email}</span>
            </a>
            <a href={BUSINESS_INFO.phoneHref} className="gc-btn is-ghost">
              <Phone size={16} />
              <span>Call {BUSINESS_INFO.phone}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
