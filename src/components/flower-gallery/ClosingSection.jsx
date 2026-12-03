import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CLOSING } from '../../data/flower-gallery/flowers.js';
import { GalleryImage } from './GalleryImage.jsx';
import { useReveal } from './useReveal.js';

export function ClosingSection() {
  const [ref, visible] = useReveal();
  return (
    <section ref={ref} className={`fg-closing${visible ? ' is-visible' : ''}`} aria-labelledby="fg-closing-title">
      <div className="fg-closing-card">
        <GalleryImage imageKey={CLOSING.image} alt={CLOSING.imageAlt} className="fg-closing-photo" />
        <div className="fg-closing-text">
          <p className="fg-eyebrow">
            <span className="fg-eyebrow-line" aria-hidden="true" />
            {CLOSING.eyebrow}
          </p>
          <h2 id="fg-closing-title" className="fg-closing-title">
            {CLOSING.title}
          </h2>
          <p className="fg-closing-copy">{CLOSING.text}</p>
          <Link to={CLOSING.cta.to} className="fg-btn">
            <span>{CLOSING.cta.label}</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
