
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { STATIC_PAGES, staticPageMeta } from '../seo/core.js';
import { SafeImage } from '../components/common/SafeImage.jsx';
import {
  Breadcrumbs,
  SectionHeading,
} from '../components/common/StateFeedback.jsx';
import { QuoteForm } from '../components/forms/QuoteForm.jsx';
import { MEDIA } from '../data/media.js';

// Wedding services
const WEDDING_SERVICES = [
  {
    slug: 'bridesmaids-bouquets',
    name: 'Bridal & Bridesmaid Bouquets',
    subtitle:
      'Hand-tied garden roses, peonies, orchids & silk ribbon tailored to your gown.',
    image: MEDIA.bridalBouquet,
  },
  {
    slug: 'hindu-wedding-decorations',
    name: 'Hindu Wedding Decorations',
    subtitle:
      'Lush marigold, crimson rose & cascading white jasmine floral Mandaps & varmalas.',
    image: MEDIA.weddingHinduMandap,
  },
  {
    slug: 'muslim-wedding-decorations',
    name: 'Muslim Wedding Decorations',
    subtitle:
      'Opulent white orchid, blush rose & candlelit gold lantern Nikah & Walima stages.',
    image: MEDIA.weddingMuslimNikah,
  },
  {
    slug: 'ceremony-and-reception',
    name: 'Ceremony Arches & Reception',
    subtitle:
      'Statement floral arches, aisle meadows & head table runners across Toronto.',
    image: MEDIA.weddingEditorial,
  },
];

export default function EventsPage() {
  const scrollToQuote = () => {
    document.getElementById('wedding-quote')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  return (
    <div className="ltf pg-white animate-fade-up">
      <PageTitle title={STATIC_PAGES['/events'].title} />
      <Seo meta={staticPageMeta('/events')} />

      {/* WEDDING HERO */}
      <section className="pg-hero is-weddings">
        <SafeImage
          src={MEDIA.weddingEditorial.src}
          webp={MEDIA.weddingEditorial.webp}
          alt="Wedding and cultural event florals by Let's Talk Flowers, Toronto"
          loading="eager"
          wrapperClassName="pg-hero-img"
        />

        <div
          className="pg-hero-shade is-weddings"
          aria-hidden="true"
        />

        <div className="pg-hero-content">
          <div className="pg-hero-inner">
            <div className="pg-hero-text">
              <p className="pg-hero-kicker">
                <Sparkles size={14} />
                <span>Toronto &amp; GTA Weddings</span>
              </p>

              <h1 className="pg-hero-h1">
                Weddings &amp; Cultural Events
              </h1>

              <p className="pg-hero-sub">
                Bespoke Toronto &amp; GTA wedding artistry — bridal
                bouquets, floral arches, lush Hindu Mandaps, and
                candlelit Muslim Nikah &amp; Walima installations.
              </p>

              <div className="pg-hero-ctas">
                <a
                  href="#wedding-quote"
                  className="pg-hero-btn"
                >
                  <span>Request A Custom Quote</span>
                  <ArrowRight size={16} />
                </a>

                <Link
                  to="/weddings"
                  className="pg-hero-btn is-glass"
                >
                  Shop Wedding Florals
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="pg-wrap is-stack">
        <Breadcrumbs
          items={[{ label: 'Weddings & Events' }]}
        />

        {/* WEDDING SERVICE CARDS */}
        <section>
          <SectionHeading
            eyebrow="Full-Service Floral Design"
            title="Explore Our Wedding Specialties"
            subtitle="Every ceremony and reception installation is custom-sketched and handcrafted by our Toronto design team."
          />

          <div className="ev-grid">
            {WEDDING_SERVICES.map((svc) => (
              <a
                key={svc.slug}
                href="#wedding-quote"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToQuote();
                }}
                className="group ev-card"
              >
                <SafeImage
                  src={svc.image.src}
                  webp={svc.image.webp}
                  alt={svc.name}
                  wrapperClassName="ev-card-img"
                  className="ev-card-img-el"
                />

                <div className="ev-card-body">
                  <h3 className="ev-card-title">
                    {svc.name}
                  </h3>

                  <p className="ev-card-sub">
                    {svc.subtitle}
                  </p>

                  <span className="ev-card-cta">
                    <span>Request A Quote</span>
                    <ArrowRight size={14} />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* WEDDING ENQUIRY FORM */}
        <section
          id="wedding-quote"
          className="ev-quote scroll-mt-24"
        >
          <SectionHeading
            eyebrow="Complimentary Consultation"
            title="Tell Us About Your Wedding Day"
            subtitle="Share your venue, ceremony tradition, and floral palette for a tailored Toronto wedding proposal."
            align="center"
          />
          <div className="ev-quote-form">
            <QuoteForm />
          </div>
        </section>
      </div>
    </div>
  );
}
