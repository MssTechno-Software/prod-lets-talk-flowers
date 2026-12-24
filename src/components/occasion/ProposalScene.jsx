import { useState } from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion, useReveal } from '../flower-gallery/useReveal.js';
import { useFilm } from './useFilm.js';
import '../../styles/love-story.css';

// =====================================================
// PROPOSAL SCENE — "Every Love Story Deserves a Beautiful Beginning", Love & Romance page
// (`proposal` section in occasionConfig).
//
// The hero's couple in a pavilion of roses: he kneels and offers her the bouquet; she takes it in both
// hands and says yes. An original 3D render (public/romance, see README there): one wide picture and a
// silent looping film of the same view. The film loads when the section is near and plays only on
// screen. With reduced motion the picture is shown.
// =====================================================

const ART = `${import.meta.env.BASE_URL}romance/`;

export default function ProposalScene({ copy }) {
  const [still] = useState(prefersReducedMotion);
  const [ref, near] = useReveal({ threshold: 0, rootMargin: '600px 0px' });
  const { stage, playing, setPlaying, props } = useFilm(still);

  return (
    <section ref={ref} className="pr" aria-labelledby="pr-title">
      <div ref={stage} className="pr-scene" role="img" aria-label={copy.imageAlt}>
        <div className="pr-art">
          <img src={`${ART}${still ? 'proposal' : 'proposal-start'}.webp`} width="2000" height="1000" alt="" loading="lazy" decoding="async" />
          {!still && near && <video {...props} src={`${ART}proposal.mp4`} width="1800" height="900" />}
        </div>
      </div>
      <div className="ocx-wrap">
        <div className="pr-words">
          <p className="ocx-kicker is-left">{copy.kicker}</p>
          <h2 id="pr-title" className="ocx-h2">
            {copy.title}
          </h2>
          <p className="ocx-sub">{copy.text}</p>
          <p className="pr-line">{copy.line}</p>
          <a href="#ocx-shop" className="ocx-btn is-primary">
            <span>{copy.cta}</span>
            <ChevronRight size={16} />
          </a>
        </div>
      </div>
      {!still && (
        <button type="button" className="pr-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      )}
    </section>
  );
}
