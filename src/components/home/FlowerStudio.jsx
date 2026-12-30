import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarHeart, ChevronRight, Clock, MousePointerClick } from 'lucide-react';
import { BUSINESS_INFO } from '../../data/site.js';
import { prefersReducedMotion, useReveal } from '../flower-gallery/useReveal.js';
import { PROJECTS, WAYS } from './flowerStudioData.js';
import '../../styles/flower-studio.css';

// =====================================================
// THE FLOWER STUDIO — homepage, every theme (switch: `homePage.flowerStudio` in websiteConfig.js).
//
// What a flower studio is, and how it differs from the flower shop: a private, design-focused workspace for
// weddings, large events, brand activations and appointments. Four photo prints lie on the studio's table;
// the one that is chosen comes to the front. They go round once by themselves, until the visitor takes over.
// =====================================================

const EACH = 4200; // milliseconds a photograph stays in front while they go round
const WAY_ICONS = [CalendarHeart, MousePointerClick, Clock];

export default function FlowerStudio() {
  const id = useId();
  const [table, visible] = useReveal({ threshold: 0.3 });
  const [{ index, last }, setShown] = useState({ index: 0, last: -1 });
  const [touring, setTouring] = useState(() => !prefersReducedMotion());

  const show = (next) => setShown((now) => (now.index === next ? now : { index: next, last: now.index }));
  useEffect(() => {
    if (!visible || !touring) return undefined;
    const soon = setTimeout(() => {
      const next = (index + 1) % PROJECTS.length;
      show(next);
      if (next === 0) setTouring(false);
    }, EACH);
    return () => clearTimeout(soon);
  }, [index, touring, visible]);
  const stop = () => setTouring(false);

  return (
    <section className="fst" aria-labelledby={`${id}-title`}>
      <div className="fst-wrap">
        <header className="fst-head">
          <p className="fst-kicker">The Flower Studio</p>
          <h2 id={`${id}-title`}>
            A Private Studio for <em>Custom Flowers</em>
          </h2>
          <p className="fst-lead">
            A private, design-focused workspace where our florists create custom arrangements for weddings, large events,
            brand activations and appointments.
          </p>
        </header>

        <div ref={table} className="fst-table" onPointerEnter={stop}>
          {PROJECTS.map((project, i) => (
            <figure
              key={project.id}
              className={`fst-print is-${(i - index + PROJECTS.length) % PROJECTS.length}${i === last ? ' is-leaving' : ''}`}
              aria-hidden={i !== index}
            >
              <img src={project.photo.webp} alt={project.alt} loading="lazy" decoding="async" />
              <figcaption>{project.name}</figcaption>
            </figure>
          ))}
          {['a', 'b', 'c'].map((petal) => (
            <span key={petal} className={`fst-petal is-${petal}`} aria-hidden="true" />
          ))}
        </div>

        <div className="fst-side" onFocus={stop}>
          <ul className="fst-projects" aria-label="What we design in the studio">
            {PROJECTS.map((project, i) => (
              <li key={project.id} className={i === index ? 'is-open' : undefined}>
                <button
                  type="button"
                  aria-expanded={i === index}
                  aria-controls={`${id}-${project.id}`}
                  onClick={() => {
                    stop();
                    show(i);
                  }}
                >
                  {project.name}
                </button>
                <div id={`${id}-${project.id}`} className="fst-more" inert={i !== index}>
                  <div>
                    <p>{project.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/contact-us" className="fst-btn">
            <span>Book a Studio Appointment</span>
            <ChevronRight size={16} />
          </Link>
        </div>

        <div className="fst-foot">
          <div className="fst-differs">
            <h3>How It Differs From a Flower Shop</h3>
            <p>No walk-in display cases. The studio works by appointment, online order or scheduled pickup.</p>
          </div>
          <ul className="fst-ways">
            {WAYS.map(({ title, text }, i) => {
              const Icon = WAY_ICONS[i];
              return (
                <li key={title}>
                  <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
                  <p>
                    <b>{title}</b>
                    {text}
                  </p>
                </li>
              );
            })}
          </ul>
          <p className="fst-shop">
            Need flowers today? Our flower shop at {BUSINESS_INFO.street} is here for you, as always. <Link to="/shop-all">Shop Flowers</Link>
          </p>
        </div>
      </div>
    </section>
  );
}
