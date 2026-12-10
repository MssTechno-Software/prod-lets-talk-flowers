import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShoppingBag,
  Truck,
} from 'lucide-react';

import '../styles/contact.css';
import contactBanner from '../assets/images/hero/Contact_Banner.png';
import contactBannerWebp from '../assets/images/hero/Contact_Banner.webp';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { staticPageMeta } from '../seo/core.js';
import { Breadcrumbs, SectionHeading } from '../components/common/StateFeedback.jsx';
import { DeliveryPartners, Reveal, SocialConnect } from '../components/contact/DeliveryShowcase.jsx';
import { QuoteForm } from '../components/forms/QuoteForm.jsx';
import { BUSINESS_INFO } from '../data/site.js';
import { DELIVERY_LOCATIONS } from '../data/navigation.js';

const MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=' +
  encodeURIComponent(BUSINESS_INFO.address);

/* ---------------------------------------------------------
   BANNER + QUICK ACTIONS
--------------------------------------------------------- */

function ContactBanner() {
  return (
    <section className="contact-banner-card">
      <h1 className="contact-sr-only">Contact Let's Talk Flowers</h1>
      {/* WebP (~117 KB) for modern browsers; the original PNG stays as the fallback. */}
      <picture>
        <source srcSet={contactBannerWebp} type="image/webp" />
        <img
          src={contactBanner}
          alt="Let's Talk Flowers — Contact Us. We'd love to hear from you."
          fetchPriority="high"
        />
      </picture>
    </section>
  );
}

/** Sits BELOW the banner (no overlap), same width as the banner. */
function QuickActions() {
  const items = [
    {
      label: 'Call us',
      value: BUSINESS_INFO.phone,
      href: BUSINESS_INFO.phoneHref,
      Icon: Phone,
    },
    {
      label: 'Email us',
      value: 'Send a message',
      href: BUSINESS_INFO.emailHref,
      Icon: Mail,
    },
    {
      label: 'Visit us',
      value: 'Get directions',
      href: MAPS_URL,
      Icon: Navigation,
      external: true,
    },
    {
      label: 'Custom order',
      value: 'Send an enquiry',
      href: '#enquiry',
      Icon: MessageCircle,
    },
  ];

  return (
    <nav className="contact-quick" aria-label="Quick contact actions">
      {items.map(({ label, value, href, Icon, external }) => (
        <a
          key={label}
          href={href}
          className="contact-quick-item"
          {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
        >
          <span className="contact-quick-icon">
            <Icon size={20} />
          </span>
          <span className="contact-quick-text">
            <small>{label}</small>
            <strong>{value}</strong>
          </span>
        </a>
      ))}
    </nav>
  );
}

/* ---------------------------------------------------------
   CONTACT DETAILS
--------------------------------------------------------- */

function ContactDetails() {
  return (
    <section className="contact-section" id="contact-details">
      <Reveal>
        <SectionHeading
          eyebrow="WE ARE HERE FOR YOU"
          title="Let's Talk"
          subtitle="Reach our team, visit our boutique or send us an enquiry."
        />
      </Reveal>

      <div className="contact-info-grid">
        <Reveal delay={0}>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noreferrer"
            className="contact-info-card"
          >
            <span className="contact-info-icon">
              <MapPin />
            </span>
            <span className="contact-info-label">VISIT OUR STORE</span>
            <strong>{BUSINESS_INFO.address}</strong>
            <span className="contact-card-action">
              Get Directions <ArrowRight size={14} />
            </span>
          </a>
        </Reveal>

        <Reveal delay={90}>
          <a href={BUSINESS_INFO.phoneHref} className="contact-info-card">
            <span className="contact-info-icon">
              <Phone />
            </span>
            <span className="contact-info-label">CALL OUR TEAM</span>
            <strong>{BUSINESS_INFO.phone}</strong>
            <span className="contact-card-action">
              Call Us <ArrowRight size={14} />
            </span>
          </a>
        </Reveal>

        <Reveal delay={180}>
          <a href={BUSINESS_INFO.emailHref} className="contact-info-card">
            <span className="contact-info-icon">
              <Mail />
            </span>
            <span className="contact-info-label">EMAIL US</span>
            <strong>{BUSINESS_INFO.email}</strong>
            <span className="contact-card-action">
              Send Email <ArrowRight size={14} />
            </span>
          </a>
        </Reveal>

        <Reveal delay={270}>
          <div className="contact-info-card">
            <span className="contact-info-icon">
              <Clock />
            </span>
            <span className="contact-info-label">STORE HOURS</span>
            <div className="contact-hours">
              {BUSINESS_INFO.hours.map((hour) => (
                <p key={hour.days}>
                  <strong>{hour.days}</strong>
                  <span>{hour.time}</span>
                </p>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}


/* ---------------------------------------------------------
   DELIVERY COVERAGE / LOCATION / SOCIAL / ENQUIRY
--------------------------------------------------------- */

function DeliveryCoverage() {
  return (
    <section className="contact-delivery-section">
      <Reveal>
        <div className="contact-delivery-heading">
          <span className="contact-eyebrow">TORONTO &amp; GTA</span>
          <h2>Where We Deliver</h2>
          <p>
            Explore our listed delivery locations. Final availability and
            delivery charges are confirmed at checkout.
          </p>
        </div>
      </Reveal>

      <div className="contact-delivery-grid">
        {DELIVERY_LOCATIONS.map((location, index) => (
          <Reveal
            key={`${location.city}-${location.postalCode}`}
            delay={(index % 6) * 60}
          >
            <div className="contact-delivery-item">
              <span className="contact-delivery-icon">
                <Truck size={17} />
              </span>
              <div>
                <strong>
                  {location.city}, {location.province}
                </strong>
                <span>{location.zoneLabel}</span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <a href="/delivery-areas" className="contact-secondary-btn">
        Explore Delivery Information <ArrowRight size={16} />
      </a>
    </section>
  );
}

function StoreLocation() {
  return (
    <Reveal>
      <section className="contact-location-section">
        <div className="contact-location-copy">
          <span className="contact-eyebrow">COME SAY HELLO</span>
          <h2>Visit Our Toronto Boutique</h2>
          <p>
            We'd love to welcome you to our store and help you find the perfect
            flowers for your occasion.
          </p>

          <div className="contact-location-address">
            <MapPin size={21} />
            <strong>{BUSINESS_INFO.address}</strong>
          </div>

          <a
            href={MAPS_URL}
            target="_blank"
            rel="noreferrer"
            className="contact-primary-btn"
          >
            Open Google Maps <ArrowRight size={17} />
          </a>
        </div>

        <div className="contact-map-frame">
          <iframe
            title="Let's Talk Flowers store location"
            src={`https://www.google.com/maps?q=${encodeURIComponent(
              BUSINESS_INFO.address
            )}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>
      </section>
    </Reveal>
  );
}


function ContactEnquiry() {
  return (
    <Reveal>
      <section className="contact-enquiry-section" id="enquiry">
        <div className="contact-enquiry-copy">
          <span className="contact-eyebrow">
            LET'S CREATE SOMETHING BEAUTIFUL
          </span>
          <h2>Have Something Special in Mind?</h2>
          <p>
            Whether it's a custom bouquet, wedding flowers, corporate event or
            a question about an order, send us your enquiry.
          </p>
          <div className="contact-enquiry-points">
            <span>
              <ShoppingBag size={17} /> Custom flower orders
            </span>
            <span>
              <Truck size={17} /> Delivery enquiries
            </span>
            <span>
              <Mail size={17} /> General questions
            </span>
          </div>
        </div>

        <div className="contact-enquiry-form">
          <QuoteForm compact />
        </div>
      </section>
    </Reveal>
  );
}

/* ---------------------------------------------------------
   PAGE
--------------------------------------------------------- */
export default function ContactPage() {
  return (
    <div className="ltf contact-page animate-fade-up">
      <PageTitle title="Contact Let's Talk Flowers" />
      <Seo meta={staticPageMeta('/contact-us')} />

      {/* Same side spacing as the home hero (45px desktop / 18px mobile) */}
      <div className="contact-hero-block">
        <ContactBanner />
        <QuickActions />
      </div>

      <div className="contact-page-wrap">
        <Breadcrumbs items={[{ label: 'Contact Us' }]} />

        <ContactDetails />
        <DeliveryPartners />
        <DeliveryCoverage />
        <StoreLocation />
        <SocialConnect />
        <ContactEnquiry />
      </div>
    </div>
  );
}