import { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { listProducts } from '../../api/catalog.js';
import { isOccasionMusicEnabled } from '../../config/websiteConfig.js';
import { PageTitle } from '../Common.jsx';
import { Breadcrumbs } from '../common/StateFeedback.jsx';
import { categoryMeta, categoryTitle } from '../../seo/core.js';
import { Seo } from '../../seo/Seo.jsx';
import { useAsync } from '../../utils/useAsync.js';
import { useReveal } from '../flower-gallery/useReveal.js';
import BabyReveal from './BabyReveal.jsx';
import { FallingPetals } from './FallingPetals.jsx';
import { OccasionHero } from './OccasionHero.jsx';
import { OccasionMusic } from './OccasionMusic.jsx';
import { OCCASION_MUSIC } from './occasionMusic.js';
import { StarField } from './StarField.jsx';
import { RemembranceScene } from './RemembranceScene.jsx';
import { groupProducts } from './productGroups.js';
import { orderSections } from './sectionOrder.js';
import {
  COLLECTION_SORTS,
  CareCards,
  ClosingMessage,
  ConsultBand,
  InspirationCards,
  IntroMessage,
  Moments,
  OccasionProductGrid,
  ProductGroups,
  ProductRail,
  ProductState,
  RoseLanguage,
  SectionHead,
  StyleTiles,
  SympathyHelpLine,
  WeddingServices,
} from './OccasionSections.jsx';
import '../../styles/occasion-redesign.css';
import '../../styles/occasion-decor.css';
import '../../styles/occasion-celebrations.css';
import '../../styles/occasion-corporate.css';

// =====================================================
// REDESIGNED OCCASION PAGE (OccasionPageLayout)
// Rendered only when the occasion's flag is on. All selectors live under `.ocx-*`, and this
// module (with its stylesheet) is loaded on demand, so the legacy page never receives it.
// =====================================================

const FAVOURITES = 4;
const COLLECTION_STEP = 12;
// Animated story under the hero (Sympathy); on demand, as it needs framer-motion.
const MemoryStory = lazy(() => import('./MemoryStory.jsx'));
// He kneels with the bouquet, she says yes (Romance).
const ProposalScene = lazy(() => import('./ProposalScene.jsx'));
// "Love in Every Colour", the LGBTQ+ story under the hero (Romance).
const ColourStory = lazy(() => import('./ColourStory.jsx'));
// They dance, and with every number of roses they have grown older; then the visitor's own number (Anniversary).
const YearsStory = lazy(() => import('./YearsStory.jsx'));
const YourYears = lazy(() => import('./YourYears.jsx'));
// "Every Year, in Every Colour", the LGBTQ+ story: a garland in the Pride colours round two couples (Anniversary).
const GarlandStory = lazy(() => import('./GarlandStory.jsx'));
// A glass lift brings flowers to every floor of an office tower (Corporate).
const FloorsStory = lazy(() => import('./FloorsStory.jsx'));
// The visitor's message and flowers on a box of roses (Corporate).
const RoseBox = lazy(() => import('./RoseBox.jsx'));

/** Fades a section in the first time it is reached (instant with reduced motion). */
function Reveal({ children }) {
  const [ref, visible] = useReveal({ threshold: 0.04 });
  return (
    <div ref={ref} className={`ocx-reveal${visible ? ' is-visible' : ''}`}>
      {children}
    </div>
  );
}

function CompleteCollection({ config, featured }) {
  const [sort, setSort] = useState('featured');
  const [shown, setShown] = useState(COLLECTION_STEP);
  const sorted = useAsync(
    () => (sort === 'featured' ? Promise.resolve(null) : listProducts({ sources: config.sources, sort })),
    [sort, config.key],
  );
  const state = sort === 'featured' ? featured : sorted;
  const products = state.data?.products ?? [];
  const copy = config.copy.collection;

  return (
    <section id="ocx-shop" className="ocx-section is-collection" aria-labelledby={`ocx-${config.key}-collection`}>
      <div className="ocx-wrap">
        <div className="ocx-collection-bar">
          <div>
            <p className="ocx-kicker is-left">{copy.kicker}</p>
            <h2 id={`ocx-${config.key}-collection`} className="ocx-h2">
              {copy.title}
            </h2>
            {products.length > 0 && <p className="ocx-count">{products.length} arrangements</p>}
          </div>
          <label className="ocx-sort">
            <span>Sort by</span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setShown(COLLECTION_STEP);
              }}
            >
              {COLLECTION_SORTS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <ProductState state={state} count={8}>
          {config.groups ? (
            <ProductGroups groups={groupProducts(products.slice(0, shown), config.groups)} />
          ) : (
            <OccasionProductGrid products={products.slice(0, shown)} eager={4} />
          )}
          <div className="ocx-more">
            {shown < products.length ? (
              <button type="button" className="ocx-btn is-outline" onClick={() => setShown((n) => n + COLLECTION_STEP)}>
                Show More Arrangements ({products.length - shown} more)
              </button>
            ) : config.groups ? null : (
              <Link to="/shop-all" className="ocx-btn is-outline">
                <span>Browse All Fresh Flowers</span>
                <ChevronRight size={16} />
              </Link>
            )}
          </div>
        </ProductState>
      </div>
    </section>
  );
}

function PopularRail({ config, exclude }) {
  const popular = useAsync(() => listProducts({ sources: config.sources, sort: 'best-selling' }), [config.key]);
  const products = useMemo(
    () => (popular.data?.products ?? []).filter((p) => !exclude.has(p.id)).slice(0, 10),
    [popular.data, exclude],
  );
  const copy = config.copy.popular;
  if (popular.data && !products.length) return null; // nothing beyond the favourites: no repeated section
  return (
    <section className="ocx-section is-popular">
      <div className="ocx-wrap">
        <SectionHead kicker={copy.kicker} title={copy.title} text={copy.text} />
        <ProductState state={popular} count={4}>
          <ProductRail products={products} label={copy.title} />
        </ProductState>
      </div>
    </section>
  );
}

export function OccasionRedesign({ config }) {
  const featured = useAsync(() => listProducts({ sources: config.sources }), [config.key]);
  const products = featured.data?.products ?? [];
  const favourites = products.slice(0, FAVOURITES);
  const favouriteIds = useMemo(() => new Set(favourites.map((p) => p.id)), [favourites]);
  const track = isOccasionMusicEnabled(config.key) ? OCCASION_MUSIC[config.key] : null;

  const blocks = {
    favourites: () => {
      const copy = config.copy.favourites;
      return (
        <section key="favourites" className="ocx-section is-favourites">
          <div className="ocx-wrap">
            <SectionHead kicker={copy.kicker} title={copy.title} text={copy.text} />
            <ProductState state={featured} count={FAVOURITES}>
              <OccasionProductGrid products={favourites} eager={4} className="is-feature" />
            </ProductState>
          </div>
        </section>
      );
    },
    popular: () => <PopularRail key="popular" config={config} exclude={favouriteIds} />,
    styles: () => (
      <section key="styles" className="ocx-section is-styles">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.styles.kicker} title={config.copy.styles.title} />
          <StyleTiles styles={config.styles} products={products} />
        </div>
      </section>
    ),
    inspiration: () => (
      <section key="inspiration" className="ocx-section is-inspiration">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.inspiration.kicker} title={config.copy.inspiration.title} text={config.copy.inspiration.text} />
          <InspirationCards items={config.inspiration} />
        </div>
      </section>
    ),
    roses: () => (
      <section key="roses" className="ocx-section is-roses">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.roses.kicker} title={config.copy.roses.title} />
          <RoseLanguage roses={config.roses} image={products.find((p) => p.image)?.image} />
        </div>
      </section>
    ),
    moments: () => (
      <section key="moments" className="ocx-section is-moments">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.moments.kicker} title={config.copy.moments.title} />
          <Moments moments={config.moments} />
        </div>
      </section>
    ),
    proposal: () => (
      <Suspense key="proposal" fallback={<div className="ocx-propose-space" />}>
        <ProposalScene copy={config.copy.proposal} />
      </Suspense>
    ),
    garlandStory: () => (
      <Suspense key="garlandStory" fallback={<div className="ocx-garland-space" />}>
        <GarlandStory copy={config.garlandStory} />
      </Suspense>
    ),
    years: () => (
      <Suspense key="years" fallback={<div className="ocx-years-space" />}>
        <YearsStory copy={config.years} />
      </Suspense>
    ),
    yourYears: () => (
      <Suspense key="yourYears" fallback={<div className="ocx-your-years-space" />}>
        <YourYears copy={config.yourYears} />
      </Suspense>
    ),
    reveal: () => <BabyReveal key="reveal" copy={config.copy.reveal} />,
    services: () => (
      <section key="services" className="ocx-section is-services">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.services.kicker} title={config.copy.services.title} />
          <WeddingServices services={config.services} />
        </div>
      </section>
    ),
    consult: () => (
      <section key="consult" className="ocx-section is-consult">
        <div className="ocx-wrap">
          <ConsultBand copy={config.copy.consult} />
        </div>
      </section>
    ),
    care: () => (
      <section key="care" className="ocx-section is-care">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.care.kicker} title={config.copy.care.title} />
          <CareCards items={config.care} />
        </div>
      </section>
    ),
    guide: () => (
      <section key="guide" className="ocx-section is-guide">
        <div className="ocx-wrap">
          <SectionHead kicker={config.copy.guide.kicker} title={config.copy.guide.title} />
          <CareCards items={config.guide} numbered />
          <SympathyHelpLine />
        </div>
      </section>
    ),
    remembrance: () => <RemembranceScene key="remembrance" copy={config.copy.remembrance} />,
    closing: () => (
      <section key="closing" className="ocx-section is-closing">
        <div className="ocx-wrap">
          <ClosingMessage copy={config.copy.closing} />
        </div>
      </section>
    ),
    collection: () => <CompleteCollection key="collection" config={config} featured={featured} />,
  };

  return (
    <div className={`ltf ocx-page ocx--${config.key}`}>
      <Seo meta={categoryMeta(config.route, featured.data?.category, products)} />
      <PageTitle title={categoryTitle(config.route, featured.data?.category?.name || config.title)} />
      {/* before the content, so music that starts with the page can be stopped straight away */}
      {track && <OccasionMusic occasion={config.key} track={track} />}
      <OccasionHero config={config} />
      <div className="ocx-wrap ocx-crumbs">
        <Breadcrumbs items={[{ label: config.title }]} />
      </div>
      {config.story && (
        <Suspense fallback={<div className="ocx-story-space" />}>
          <MemoryStory copy={config.story} />
        </Suspense>
      )}
      {config.colourStory && (
        <Suspense fallback={<div className="ocx-colour-space" />}>
          <ColourStory copy={config.colourStory} />
        </Suspense>
      )}
      {config.floors && (
        <Suspense fallback={<div className="ocx-floors-space" />}>
          <FloorsStory copy={config.floors} />
          <RoseBox copy={config.roseBox} />
        </Suspense>
      )}
      {config.intro && (
        <section className="ocx-section is-intro">
          <div className="ocx-wrap">
            <IntroMessage copy={config.intro} />
          </div>
        </section>
      )}
      {orderSections(config.sections).map((id) => {
        const block = blocks[id]?.();
        return config.reveal && block ? <Reveal key={id}>{block}</Reveal> : block;
      })}
      {config.fallingPetals && <FallingPetals />}
      {config.starField && <StarField />}
    </div>
  );
}

export default OccasionRedesign;
