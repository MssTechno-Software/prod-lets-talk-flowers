
import { Link, useLocation } from 'react-router-dom';
import {
  Award,
  Clock,
  Flower2,
  Heart,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Truck,
} from 'lucide-react';

import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { STATIC_PAGES, DELIVERY_H1, staticPageMeta } from '../seo/core.js';
import { SafeImage } from '../components/common/SafeImage.jsx';
import {
  Breadcrumbs,
  SectionHeading,
} from '../components/common/StateFeedback.jsx';
import { QuoteForm } from '../components/forms/QuoteForm.jsx';

import { DELIVERY_LOCATIONS } from '../data/navigation.js';
import { BUSINESS_INFO } from '../data/site.js';
import { MEDIA } from '../data/media.js';

// ------------------------------------------------------
// Studio Hero
// ------------------------------------------------------

function StudioHero({ heading }) {
  return (
    <section className="pg-hero is-about">
      <SafeImage
        src={MEDIA.aboutAtelierStudio.src}
        webp={MEDIA.aboutAtelierStudio.webp}
        alt={heading}
        loading="eager"
        wrapperClassName="pg-hero-img"
      />

      <div className="pg-hero-shade" aria-hidden="true" />

      <div className="pg-hero-content">
        <div className="pg-hero-inner">
          <div className="pg-hero-text">
            <p className="pg-hero-kicker">
              <Sparkles size={14} />
              <span>Toronto · 803 Danforth Ave</span>
            </p>

            <h1 className="pg-hero-h1">{heading}</h1>

            <p className="pg-hero-sub">
              Family-owned floral boutique in the heart of Danforth Village —
              crafting lush garden-style bouquets, holiday centerpieces, and
              unforgettable Toronto celebrations every single day.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// ------------------------------------------------------
// Contact Showcase
// ------------------------------------------------------

function ContactShowcase() {
  return (
    <div className="ab-contact">
      <div className="ab-contact-left">
        <div>
          <p className="ab-contact-kicker">
            Visit Our Toronto Boutique
          </p>

          <h2 className="ab-contact-h2">
            Let&rsquo;s Talk Flowers
          </h2>
        </div>

        <div className="ab-contact-list">
          <p className="is-top">
            <MapPin size={20} className="is-gold ab-nudge" />
            <span>{BUSINESS_INFO.address}</span>
          </p>

          <p>
            <Phone size={20} className="is-gold" />
            <a href={BUSINESS_INFO.phoneHref}>
              {BUSINESS_INFO.phone}
            </a>
          </p>

          <p>
            <Mail size={20} className="is-gold" />
            <a href={BUSINESS_INFO.emailHref}>
              {BUSINESS_INFO.email}
            </a>
          </p>

          <div className="ab-hours">
            <Clock size={20} className="is-gold ab-nudge" />

            <div>
              {BUSINESS_INFO.hours.map((h) => (
                <p key={h.days}>
                  <strong>{h.days}:</strong> {h.time}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="ab-contact-right">
        <h3 className="ab-contact-h3">
          Send Us a Message or Custom Order Request
        </h3>

        <p className="ab-contact-p">
          Planning a wedding, corporate holiday gifting, or custom bouquet?
          Fill out the form below and our florists will reply promptly.
        </p>

        <QuoteForm compact />
      </div>
    </div>
  );
}

// ------------------------------------------------------
// About / Contact Layout
// ------------------------------------------------------

function AboutLayout({ section }) {
  const isContact = section === 'contact';

  const heading = isContact
    ? 'Contact & Visit Us'
    : "About Let's Talk Flowers";

  const { hash } = useLocation();

  return (
    <div className="ltf pg-white animate-fade-up">
      <PageTitle title={heading} />
      <Seo meta={staticPageMeta(isContact ? '/contact-us' : '/about-us')} />

      <StudioHero heading={heading} />

      <div className="pg-wrap is-about">
        <Breadcrumbs items={[{ label: heading }]} />

        <div className="ab-cards">
          {[
            {
              icon: Flower2,
              title: 'Fresh Morning Blooms',
              body: 'Every rose, lily, amaryllis, and orchid is hand-selected at dawn for maximum vase longevity and fragrance.',
            },
            {
              icon: Heart,
              title: 'Artisan Danforth Florists',
              body: 'Designed by hand in our studio — never shipped in cardboard boxes, always delivered chilled in water.',
            },
            {
              icon: Award,
              title: 'Toronto & GTA Same-Day',
              body: 'Reliable white-glove hand delivery across Toronto, North York, Scarborough, Mississauga, Markham & Vaughan.',
            },
          ].map((card) => {
            const Icon = card.icon;

            return (
              <div key={card.title} className="ab-card">
                <div className="ab-card-icon">
                  <Icon size={20} />
                </div>

                <h2 className="ab-card-title">
                  {card.title}
                </h2>

                <p className="ab-card-body">
                  {card.body}
                </p>
              </div>
            );
          })}
        </div>

        {!isContact && (
          <div
            className="ab-story"
            id="artistry"
            data-highlight={
              hash === '#artistry' || undefined
            }
          >
            <div className="ab-story-text">
              <p className="home-kicker">
                Craftsmanship &amp; Passion
              </p>

              <h2 className="ab-story-h2">
                Where Every Stem Tells a Personal Story
              </h2>

              <p>
                At <strong>Let&rsquo;s Talk Flowers</strong>, we believe
                flowers carry emotion long after they arrive. Whether it&rsquo;s
                a blushing pastel birthday bouquet, a candlelit Christmas
                centerpiece for family dinner, a vibrant Hindu Mandap, or a
                peaceful white sympathy spray, our florists design every stem
                with genuine care.
              </p>

              <p>
                Step inside our sunlit corner studio at{' '}
                <strong>803 Danforth Ave</strong> to smell fresh eucalyptus
                and Ecuadorian roses, pick your custom ribbon, or chat
                directly with our designers about your next celebration.
              </p>

              <div className="ab-story-ctas">
                <Link
                  to="/our-summer-collection"
                  className="ab-btn"
                >
                  Shop Our Bouquets
                </Link>

                <Link
                  to="/events"
                  className="ab-btn is-ghost"
                >
                  Explore Weddings
                </Link>
              </div>
            </div>

            <div className="ab-story-imgs">
              <SafeImage
                src={MEDIA.pinkBouquet.src}
                webp={MEDIA.pinkBouquet.webp}
                alt="Pink garden bouquet by Let's Talk Flowers"
                wrapperClassName="ab-story-img"
              />

              <SafeImage
                src={MEDIA.blushBouquet.src}
                webp={MEDIA.blushBouquet.webp}
                alt="Blush bouquet by Let's Talk Flowers"
                wrapperClassName="ab-story-img is-offset"
              />
            </div>
          </div>
        )}

        <ContactShowcase />
      </div>
    </div>
  );
}

// ------------------------------------------------------
// About Page
// ------------------------------------------------------

export function AboutPage() {
  return <AboutLayout section="about" />;
}

// ------------------------------------------------------
// Contact Page
// ------------------------------------------------------

export function ContactPage() {
  return <AboutLayout section="contact" />;
}

// ------------------------------------------------------
// Delivery Page
// ------------------------------------------------------

export function DeliveryPage() {
  return (
    <div className="ltf pg-wrap is-narrow animate-fade-up">
      <PageTitle title={STATIC_PAGES['/delivery-areas'].title} />
      <Seo meta={staticPageMeta('/delivery-areas')} />
      {/* The page's single h1 for search engines and screen readers (visually hidden; the visible heading is an h2). */}
      <h1 className="ltf-sr-only">{DELIVERY_H1}</h1>

      <Breadcrumbs
        items={[{ label: 'Delivery Price & Time' }]}
      />

      <SectionHeading
        eyebrow="Toronto & GTA"
        title="Delivery Areas & Times"
        subtitle="Order before 2:00 PM for hand delivery the same day. The delivery fee for your address is calculated at checkout."
      />

      <div className="dl-grid">
        {DELIVERY_LOCATIONS.map((loc) => (
          <div key={loc.postalCode} className="dl-card">
            <Truck size={18} className="is-olive" />

            <div>
              <p className="dl-city">
                {loc.city}, {loc.province}
              </p>

              <p className="dl-zone">
                {loc.zoneLabel}
              </p>
            </div>
          </div>
        ))}
      </div>

      <p className="dl-note">
        Questions about a delivery? Call{' '}
        <strong>{BUSINESS_INFO.phone}</strong> or{' '}
        <Link to="/contact-us">contact us</Link>.
      </p>
    </div>
  );
}
