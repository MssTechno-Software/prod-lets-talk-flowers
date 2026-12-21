import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion, useReveal } from '../flower-gallery/useReveal.js';
import '../../styles/baby-reveal.css';

// =====================================================
// BABY REVEAL — "Boy or Girl?" film on the New Baby page (`reveal` in its sections list).
//
// Two short 3D-rendered films (public/newbaby/reveal-girl.mp4, reveal-boy.mp4; original artwork,
// silent) that differ only in the reveal. They take turns, or the visitor picks one. The words
// are real HTML, timed to the film. The first film loads when the section is near, the second once
// the first is playing; both pause off screen. A film hands over just before its closing fade to
// one that starts just after its opening fade, so the story runs on without a gap. With reduced motion the poster is shown instead.
// =====================================================

const ART = `${import.meta.env.BASE_URL}newbaby/`;
const REVEAL_AT = 9;
const FROM = 0.8; // after the opening fade
const HANDOVER = 12.75; // before the closing fade
const WHO = ['girl', 'boy'];

/** Words on the film at a moment: { id, kind, text } or null. */
function lineAt(t, who, copy) {
  if (t > 1.1 && t < 3) return { id: 'hello', kind: 'bubble', text: copy.hello };
  if (t > 3.6 && t < 5.9) return { id: 'ask', kind: 'bubble', text: copy.ask };
  // the baby claps on each count
  for (const [n, at] of [['3', 6.35], ['2', 7.2], ['1', 8.05]]) if (t > at && t < at + 0.8) return { id: n, kind: 'count', text: n };
  if (t > REVEAL_AT + 0.45 && t < 13.2) return { id: who, kind: 'reveal', text: copy[who] };
  return null;
}

export default function BabyReveal({ copy }) {
  const [still] = useState(prefersReducedMotion);
  const [ref, near] = useReveal({ threshold: 0, rootMargin: '500px 0px' });
  const stage = useRef(null);
  const films = useRef({});
  const onScreen = useRef(false);
  const [who, setWho] = useState('girl');
  const [playing, setPlaying] = useState(true);
  const [both, setBoth] = useState(false); // second film may load
  const [line, setLine] = useState(still ? { id: 'girl', kind: 'reveal', text: copy.girl } : null);
  const state = useRef({});
  state.current = { who, playing };

  // Play the chosen film only while the stage is on screen.
  const sync = () => {
    const { who: now, playing: wanted } = state.current;
    for (const id of WHO) {
      const film = films.current[id];
      if (!film) continue;
      if (id === now && wanted && onScreen.current && !document.hidden) film.play().catch(() => {});
      else film.pause();
    }
  };
  useEffect(sync, [who, playing, both, near]);
  useEffect(() => {
    if (still) return undefined;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    watcher.observe(stage.current);
    document.addEventListener('visibilitychange', sync);
    return () => {
      watcher.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [still]);

  /** Shows a film from the start, or from the last count when the visitor picks one. */
  const show = (id, from = FROM) => {
    setBoth(true);
    const film = films.current[id];
    if (film) film.currentTime = from;
    setLine(null);
    setWho(id);
    sync(); // the same film going round again
  };
  const pick = (id) => {
    setPlaying(true);
    show(id, 7.9);
  };
  const follow = (e, id) => {
    if (id !== state.current.who) return;
    const film = e.currentTarget;
    if (film.currentTime >= HANDOVER) {
      // to the other film if it is ready, otherwise round again
      const other = id === 'girl' ? 'boy' : 'girl';
      show(films.current[other]?.readyState >= 3 ? other : id);
      return;
    }
    const next = lineAt(film.currentTime, id, copy);
    setLine((old) => (old?.id === next?.id ? old : next));
  };

  return (
    <section ref={ref} className={`ocx-section br is-${who}`} aria-labelledby="br-title">
      <div ref={stage} className="br-stage" role="group" aria-label={copy.filmAlt}>
        <img className="br-poster" src={`${ART}${still ? 'reveal-poster' : 'reveal-start'}.webp`} width="2160" height="900" alt="" loading="lazy" decoding="async" />
        {!still &&
          near &&
          WHO.filter((id) => id === 'girl' || both).map((id) => (
            <video
              key={id}
              ref={(el) => {
                films.current[id] = el;
              }}
              className={id === who ? 'is-on' : ''}
              src={`${ART}reveal-${id}.mp4`}
              width="2160"
              height="900"
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              tabIndex={-1}
              onPlaying={() => setBoth(true)}
              onTimeUpdate={(e) => follow(e, id)}
              onLoadedMetadata={(e) => {
                if (e.currentTarget.currentTime < FROM) e.currentTarget.currentTime = FROM;
              }}
              onCanPlay={sync}
              onEnded={() => show(id)}
            />
          ))}
        <div className="br-words" aria-hidden="true">
          {line && (
            <p key={line.id} className={`is-${line.kind}`}>
              {line.text}
            </p>
          )}
        </div>
        {!still && (
          <button type="button" className="br-toggle" onClick={() => setPlaying((v) => !v)} aria-label={playing ? 'Pause animation' : 'Play animation'}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
      </div>
      <div className="ocx-wrap br-copy">
        <p className="br-kicker">{copy.kicker}</p>
        <h2 id="br-title" className="br-title">
          {copy.title}
        </h2>
        <p className="br-text">{copy.text}</p>
        {!still && (
          <div className="br-picks">
            <span>{copy.guess}</span>
            <button type="button" className="is-boy" onClick={() => pick('boy')}>
              <i aria-hidden="true" /> Boy
            </button>
            <button type="button" className="is-girl" onClick={() => pick('girl')}>
              <i aria-hidden="true" /> Girl
            </button>
          </div>
        )}
        <a href="#ocx-shop" className="ocx-btn is-primary">
          <span>{copy.cta}</span>
          <ChevronRight size={16} />
        </a>
      </div>
    </section>
  );
}
