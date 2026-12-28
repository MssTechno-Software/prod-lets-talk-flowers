import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { STATIC_PAGES, staticPageMeta } from '../seo/core.js';
import { Breadcrumbs } from '../components/common/StateFeedback.jsx';
import { BackToTop } from '../components/flower-gallery/BackToTop.jsx';
import { CategoryNav } from '../components/flower-gallery/CategoryNav.jsx';
import { ClosingSection } from '../components/flower-gallery/ClosingSection.jsx';
import { FlowerSection } from '../components/flower-gallery/FlowerSection.jsx';
import { GalleryHero } from '../components/flower-gallery/GalleryHero.jsx';
import { Lightbox } from '../components/flower-gallery/Lightbox.jsx';
import { scrollToElement } from '../components/flower-gallery/useReveal.js';
import { getImage } from '../data/flower-gallery/assets.js';
import { CATEGORIES, FLOWERS } from '../data/flower-gallery/flowers.js';
import '../components/flower-gallery/flower-gallery.css';

/** A flower's photographs and variety charts, in viewing order, for the lightbox. */
function lightboxItems(flower) {
  const entries = [
    { key: flower.image, title: flower.name, caption: flower.botanical },
    ...flower.media.map((m) => ({ key: m.image, title: flower.name, caption: m.caption })),
  ];
  return entries.map((e) => ({ ...e, src: getImage(e.key).src }));
}

export default function FlowerGalleryPage() {
  const [active, setActive] = useState('all');
  const [lightbox, setLightbox] = useState(null); // { items, index }
  const pageRef = useRef(null);
  const collectionRef = useRef(null);
  const pendingScroll = useRef(null); // element id to scroll to after the list re-renders

  // The site header is sticky: keep the gallery's filter bar docked just below it.
  useEffect(() => {
    const header = document.querySelector('.ltf-header');
    const page = pageRef.current;
    if (!header || !page) return undefined;
    const update = () => page.style.setProperty('--fg-header', `${header.getBoundingClientRect().height}px`);
    update();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(header);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const shown = useMemo(() => (active === 'all' ? FLOWERS : FLOWERS.filter((f) => f.slug === active)), [active]);
  const activeName = CATEGORIES.find((c) => c.slug === active)?.name ?? 'All Flowers';

  // After a filter change has rendered, glide to the requested place.
  useEffect(() => {
    const target = pendingScroll.current;
    if (!target) return;
    pendingScroll.current = null;
    requestAnimationFrame(() => scrollToElement(target === 'collection' ? collectionRef.current : document.getElementById(target)));
  }, [active]);

  const selectCategory = useCallback(
    (slug) => {
      if (slug === active) {
        scrollToElement(collectionRef.current);
        return;
      }
      pendingScroll.current = 'collection';
      setActive(slug);
    },
    [active],
  );

  const goToNext = useCallback(
    (next) => {
      if (active === 'all') scrollToElement(document.getElementById(`flower-${next.slug}`));
      else {
        pendingScroll.current = 'collection';
        setActive(next.slug);
      }
    },
    [active],
  );

  const openImage = useCallback((flower, key) => {
    const items = lightboxItems(flower);
    const index = items.findIndex((i) => i.key === key);
    if (index >= 0) setLightbox({ items, index });
  }, []);

  return (
    <div ref={pageRef} className="ltf fg-page">
      <PageTitle title={STATIC_PAGES['/flower-gallery'].title} />
      <Seo meta={staticPageMeta('/flower-gallery')} />
      <div className="fg-crumbs">
        <Breadcrumbs items={[{ label: 'Flower Gallery' }]} />
      </div>

      <GalleryHero onExplore={() => scrollToElement(collectionRef.current)} />

      <CategoryNav active={active} onSelect={selectCategory} />

      <section ref={collectionRef} className="fg-collection" aria-labelledby="fg-collection-title">
        <header className="fg-collection-head">
          <p className="fg-eyebrow is-center">
            <span className="fg-eyebrow-line" aria-hidden="true" />
            Flower Gallery
            <span className="fg-eyebrow-line" aria-hidden="true" />
          </p>
          <h2 id="fg-collection-title" className="fg-collection-title" aria-live="polite">
            {active === 'all' ? (
              <>
                Choose your <em>flower type</em>
              </>
            ) : (
              <em>{activeName}</em>
            )}
          </h2>
          <p className="fg-collection-sub">
            {active === 'all'
              ? `${FLOWERS.length} flowers — their meanings, colours and varieties. Tap any photograph to view it larger.`
              : `Showing one flower. Choose “All Flowers” to see the full gallery.`}
          </p>
        </header>

        <div key={active} className="fg-list">
          {shown.map((flower) => {
            const n = FLOWERS.indexOf(flower);
            return (
              <FlowerSection
                key={flower.slug}
                flower={flower}
                number={n + 1}
                next={FLOWERS[n + 1]}
                onNext={goToNext}
                onOpen={(key) => openImage(flower, key)}
              />
            );
          })}
          {active !== 'all' && (
            <div className="fg-show-all">
              <button type="button" className="fg-btn is-outline" onClick={() => selectCategory('all')}>
                View All Flowers
              </button>
            </div>
          )}
        </div>
      </section>

      <ClosingSection />
      <BackToTop />

      {lightbox && (
        <Lightbox
          items={lightbox.items}
          index={lightbox.index}
          onIndex={(index) => setLightbox((l) => ({ ...l, index }))}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
