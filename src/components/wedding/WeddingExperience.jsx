import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { categoryMeta, categoryTitle } from '../../seo/core.js';
import { Seo } from '../../seo/Seo.jsx';
import { PageTitle } from '../Common.jsx';
import { Breadcrumbs } from '../common/StateFeedback.jsx';
import { SafeImage } from '../common/SafeImage.jsx';
import { prefersReducedMotion } from '../flower-gallery/useReveal.js';
import { OccasionAnimationLayer } from '../occasion/OccasionAnimationLayer.jsx';
import { Mandala, Toran, WeddingDefs } from './WeddingArt.jsx';
import { ComingSoonCollection, ExperienceCards, PlanBand, Reveal, WeddingVisual } from './WeddingParts.jsx';
import { WEDDING_EXPERIENCES, enabledPages } from './weddingConfig.js';

/** One wedding tradition. The structure is shared; palette, hero, layout and motion are its own. */
export function WeddingExperience({ experience }) {
  const { key, name, hero, layout, sections } = experience;
  const { hash } = useLocation();
  const others = enabledPages(WEDDING_EXPERIENCES, key);

  // Menu links point at a section (/weddings/vivaha#mandap-decorations).
  useEffect(() => {
    if (!hash) return undefined;
    const raf = requestAnimationFrame(() =>
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' }),
    );
    return () => cancelAnimationFrame(raf);
  }, [hash]);

  return (
    <div className={`ltf wed-page wed--${key}`}>
      <PageTitle title={categoryTitle(`weddings/${key}`, name)} />
      <Seo meta={categoryMeta(`weddings/${key}`)} />
      {key === 'vivaha' && <WeddingDefs />}

      <section className="wed-hero">
        <div className="wed-hero-photo">
          {key === 'mehndi' && <Mandala />}
          <div className="wed-hero-frame">
            <SafeImage src={hero.image.src} webp={hero.image.webp} alt={hero.imageAlt} loading="eager" fetchPriority="high" wrapperClassName="wed-img" className="wed-img-el" />
          </div>
        </div>
        {key === 'vivaha' && <Toran />}
        {key === 'christian' && <div className="wed-rays" aria-hidden="true" />}
        <OccasionAnimationLayer recipe={experience.animation} className="wed-anim" />
        <div className="wed-wrap wed-hero-inner">
          <div className="wed-hero-copy">
            <p className="wed-kicker">{hero.eyebrow}</p>
            <h1 className="wed-h1">{hero.heading}</h1>
            <p className="wed-hero-text">{hero.text}</p>
            <div className="wed-actions">
              <a href={`#${sections[0].id}`} className="wed-btn is-solid">Explore {name}</a>
              <a href="#collection" className="wed-btn">The Collection</a>
            </div>
          </div>
        </div>
      </section>

      <div className="wed-wrap wed-crumbs">
        <Breadcrumbs items={[{ label: 'Weddings', to: '/weddings' }, { label: name }]} />
      </div>

      <Reveal className="wed-wrap wed-intro">
        <p>{experience.intro}</p>
      </Reveal>

      <div className={`wed-wrap wed-stories is-${layout}`}>
        {sections.map((s, i) => (
          <Reveal key={s.id} as="section" id={s.id} className="wed-story" aria-labelledby={`${s.id}-title`} delay={layout === 'alternate' ? 0 : (i % 3) * 120}>
            <WeddingVisual item={s} />
            <div className="wed-story-copy">
              <h2 id={`${s.id}-title`}>{s.title}</h2>
              <p>{s.text}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <ComingSoonCollection items={experience.collection} />
      <PlanBand />

      {others.length > 0 && (
        <section className="wed-section is-more">
          <div className="wed-wrap">
            <p className="wed-kicker wed-more-head">Explore the Other Celebrations</p>
            <ExperienceCards compact experiences={others} />
          </div>
        </section>
      )}
    </div>
  );
}

export default WeddingExperience;
