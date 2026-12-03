import { ArrowRight } from 'lucide-react';
import { getImage } from '../../data/flower-gallery/assets.js';
import { ContentBlocks } from './ContentBlocks.jsx';
import { GalleryImage } from './GalleryImage.jsx';
import { useReveal } from './useReveal.js';

/** One flower from the encyclopedia: photograph, meaning & information, then its variety photos/charts. */
export function FlowerSection({ flower, number, onOpen, next, onNext }) {
  const [ref, visible] = useReveal({ threshold: 0.06 });
  const no = String(number).padStart(2, '0');
  const titleId = `fg-title-${flower.slug}`;

  return (
    <article
      ref={ref}
      id={`flower-${flower.slug}`}
      className={`fg-flower ${number % 2 ? 'is-left' : 'is-right'}${visible ? ' is-visible' : ''}`}
      aria-labelledby={titleId}
    >
      <div className="fg-flower-intro">
        <figure className="fg-flower-media">
          <GalleryImage
            imageKey={flower.image}
            alt={flower.imageAlt}
            className="fg-flower-main"
            loading={number <= 2 ? 'eager' : 'lazy'}
            onOpen={() => onOpen(flower.image)}
          />
          <span className="fg-flower-no" aria-hidden="true">
            {no}
          </span>
        </figure>

        <div className="fg-flower-text">
          <p className="fg-eyebrow fg-stagger" style={{ '--d': '0ms' }}>
            <span className="fg-eyebrow-line" aria-hidden="true" />
            {flower.kicker} · No. {no}
          </p>
          <h2 id={titleId} className="fg-flower-name fg-stagger" style={{ '--d': '80ms' }}>
            {flower.name}
            {flower.subtitle && <span className="fg-flower-subtitle"> {flower.subtitle}</span>}
          </h2>
          <p className="fg-flower-latin fg-stagger" style={{ '--d': '140ms' }}>
            <em>{flower.botanical}</em>
          </p>
          <span className="fg-rule fg-stagger" style={{ '--d': '170ms' }} aria-hidden="true" />
          <ContentBlocks blocks={flower.content} />
        </div>
      </div>

      {flower.media.length > 0 && (
        <div className="fg-media-list">
          {flower.media.map((m, i) => {
            const { width, height } = getImage(m.image);
            return (
              <figure
                key={m.image}
                className={`fg-media${m.chart ? ' is-chart' : ''}${height > width ? ' is-portrait' : ''}`}
                style={{ '--i': i }}
              >
                <GalleryImage imageKey={m.image} alt={m.alt} fit="natural" className="fg-media-photo" onOpen={() => onOpen(m.image)} />
                <figcaption className="fg-media-caption">
                  <span>{m.caption}</span>
                  {m.chart && <span className="fg-media-hint">Tap to enlarge</span>}
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {flower.varieties && (
        <div className="fg-var-names">
          <h3 className="fg-mini-title">{flower.varieties.title}</h3>
          <ul>
            {flower.varieties.names.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {next && (
        <div className="fg-next">
          <button type="button" className="fg-next-btn" onClick={() => onNext(next)}>
            <span className="fg-next-label">Next in the gallery</span>
            <span className="fg-next-name">
              {next.name} <ArrowRight size={16} />
            </span>
          </button>
        </div>
      )}
    </article>
  );
}
