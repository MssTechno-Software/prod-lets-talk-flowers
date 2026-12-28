import { Navigate, useParams } from 'react-router-dom';
import { PageTitle } from '../components/Common.jsx';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { OccasionAnimationLayer } from '../components/occasion/OccasionAnimationLayer.jsx';
import { WeddingExperience } from '../components/wedding/WeddingExperience.jsx';
import { FairyLights, Flourish } from '../components/wedding/WeddingArt.jsx';
import { ExperienceCards, PlanBand, WeddingProducts } from '../components/wedding/WeddingParts.jsx';
import { WeddingService } from '../components/wedding/WeddingService.jsx';
import { WEDDING_EXPERIENCES, WEDDING_LANDING, WEDDING_SERVICES, enabledPages } from '../components/wedding/weddingConfig.js';
import { isWeddingEnabled, isWeddingPageEnabled } from '../config/websiteConfig.js';
import { categoryMeta, categoryTitle } from '../seo/core.js';
import { Seo } from '../seo/Seo.jsx';
import CategoryPage from './CategoryPage.jsx';
import '../styles/weddings.css';

function WeddingLanding() {
  const { image, eyebrow, heading, text, animation } = WEDDING_LANDING;
  const experiences = enabledPages(WEDDING_EXPERIENCES);
  return (
    <div className="ltf wed-page wed--landing">
      <PageTitle title={categoryTitle('weddings', 'Weddings')} />
      <Seo meta={categoryMeta('weddings')} />
      <section className="wed-landing-hero">
        <SafeImage src={image.src} webp={image.webp} alt="" loading="eager" fetchPriority="high" wrapperClassName="wed-img" className="wed-img-el" />
        {/* the same photograph mirrored, so flowers frame both sides of the copy */}
        <div className="wed-landing-mirror" aria-hidden="true">
          <img src={image.src} alt="" />
        </div>
        <FairyLights />
        <OccasionAnimationLayer recipe={animation} className="wed-anim" />
        <div className="wed-wrap wed-hero-copy">
          <p className="wed-kicker">{eyebrow}</p>
          <h1 className="wed-h1">
            {heading[0]} <em>{heading[1]}</em>
          </h1>
          <Flourish />
          <p className="wed-hero-text">{text}</p>
          <div className="wed-actions">
            {experiences.length > 0 && <a href="#celebrations" className="wed-btn is-solid">Explore Celebrations</a>}
            <a href="#products" className="wed-btn">Shop Wedding Flowers</a>
          </div>
        </div>
      </section>
      {experiences.length > 0 && (
        <section id="celebrations" className="wed-wrap wed-landing-cards" aria-label="Wedding experiences">
          <ExperienceCards experiences={experiences} />
        </section>
      )}
      <WeddingProducts links={enabledPages(WEDDING_SERVICES)} />
      <PlanBand />
    </div>
  );
}

/**
 * /weddings and /weddings/:experience. Every page follows its own switch in `websiteConfig.weddings`:
 * true → the designed page; false → the original BigCommerce listing for that address (the
 * traditions have none, so they are then Page Not Found).
 */
export default function WeddingsPage() {
  const { experience } = useParams();
  const path = experience ? `weddings/${experience}` : 'weddings';
  if (!experience && isWeddingEnabled('mainPage')) return <WeddingLanding />;
  if (experience === 'cermony-florals' && isWeddingPageEnabled('ceremony-florals')) {
    // The category's URL in BigCommerce is misspelled; its page here is /weddings/ceremony-florals.
    return <Navigate to="/weddings/ceremony-florals" replace />;
  }
  if (experience && isWeddingPageEnabled(experience)) {
    if (Object.hasOwn(WEDDING_EXPERIENCES, experience)) {
      return <WeddingExperience key={experience} experience={WEDDING_EXPERIENCES[experience]} />;
    }
    if (Object.hasOwn(WEDDING_SERVICES, experience)) {
      return <WeddingService key={experience} service={WEDDING_SERVICES[experience]} />;
    }
  }
  return <CategoryPage key={path} path={path} />;
}
