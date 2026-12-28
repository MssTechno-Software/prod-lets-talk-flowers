import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { categoryMeta, categoryTitle } from '../../seo/core.js';
import { Seo } from '../../seo/Seo.jsx';
import { PageTitle } from '../Common.jsx';
import { Breadcrumbs } from '../common/StateFeedback.jsx';
import { OccasionAnimationLayer } from '../occasion/OccasionAnimationLayer.jsx';
import { ExperienceCards, PlanBand, Reveal, WeddingProducts, WeddingVisual } from './WeddingParts.jsx';
import { WEDDING_LANDING, WEDDING_SERVICES, enabledPages } from './weddingConfig.js';

/** One wedding service (arches, bridesmaids bouquets, ceremony florals) with its live products. */
export function WeddingService({ service }) {
  const { key, name, tradition, hero, styles, stylesTitle } = service;
  const path = `weddings/${key}`;
  const others = enabledPages(WEDDING_SERVICES, key);

  return (
    <div className={`ltf wed-page wed--service wed--${key}`}>
      <PageTitle title={categoryTitle(path, name)} />
      <Seo meta={categoryMeta(path)} />

      <section className="wed-service-hero">
        <OccasionAnimationLayer recipe={WEDDING_LANDING.animation} className="wed-anim" />
        <div className="wed-wrap">
          <Breadcrumbs items={[{ label: 'Weddings', to: '/weddings' }, { label: name }]} />
          <div className="wed-service-grid">
            <div className="wed-hero-copy">
              <p className="wed-kicker">
                {name} · {tradition}
              </p>
              <h1 className="wed-h1">{hero.heading}</h1>
              <p className="wed-hero-text">{hero.text}</p>
              <div className="wed-actions">
                <a href="#styles" className="wed-btn is-solid">Explore Styles</a>
                <Link to="/events" className="wed-btn">
                  Request a Quote <ArrowRight size={15} />
                </Link>
              </div>
            </div>
            <div className="wed-service-photos">
              <WeddingVisual item={{ ...hero, alt: hero.imageAlt }} loading="eager" className="is-main" />
              <WeddingVisual item={hero.accent} loading="eager" className="is-accent" />
            </div>
          </div>
        </div>
      </section>

      <section id="styles" className="wed-section is-styles" aria-labelledby="wed-styles-title">
        <div className="wed-wrap">
          <Reveal className="wed-head">
            <h2 id="wed-styles-title" className="wed-h2">{stylesTitle}</h2>
          </Reveal>
          <div className="wed-styles">
            {styles.map((s, i) => (
              <Reveal key={s.title} as="article" className="wed-style" delay={i * 130}>
                <WeddingVisual item={s} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <WeddingProducts path={path} />
      <PlanBand />

      {others.length > 0 && (
        <section className="wed-section is-more">
          <div className="wed-wrap">
            <p className="wed-kicker wed-more-head">More Wedding Florals</p>
            <ExperienceCards compact experiences={others} />
          </div>
        </section>
      )}
    </div>
  );
}

export default WeddingService;
