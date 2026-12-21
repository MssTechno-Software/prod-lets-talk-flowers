import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { prefersReducedMotion, useReveal } from '../flower-gallery/useReveal.js';
import '../../styles/occasion-proposal.css';

// =====================================================
// FILM STORY — an animated film across the full width, with its story and call to action below.
// Used by Romance: proposalScene.js (`proposal` in the sections list).
//
// The film is drawn on canvas. Its code loads when the section is near; it plays only while it is
// on screen and the tab is visible, and lowers its own resolution on slow devices. With reduced
// motion a single frame is shown instead. A film exports DURATION, FINALE_AT, STILL_AT, createScene.
// `load` must be a stable function.
// =====================================================

const MAX_PIXELS = 1_100_000;

function Film({ copy, load: loadFilm }) {
  const stage = useRef(null);
  const canvas = useRef(null);
  const line = useRef(null);
  const wantsPlay = useRef(true);
  const sync = useRef(() => {});
  const [playing, setPlaying] = useState(true);
  const [still] = useState(prefersReducedMotion);

  useEffect(() => {
    let film;
    let scene;
    let raf = 0;
    let last = 0;
    let time = 0;
    let near = false;
    let onScreen = false;
    let gone = false;
    let quality = 1;
    let slow = 0;

    const paint = () => {
      scene.draw(time);
      const a = Math.min(1, Math.max(0, (time - film.FINALE_AT) / 1.4)) * Math.min(1, Math.max(0, (film.DURATION - 0.9 - time) / 0.6));
      line.current.style.opacity = a;
      line.current.style.transform = `translateY(${(1 - a) * 14}px)`;
    };
    const fit = () => {
      const { width, height } = stage.current.getBoundingClientRect();
      if (!scene || !width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (width * height)));
      scene.resize(width, height, dpr * quality);
      paint();
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      time = (time + Math.min(dt, 0.1)) % film.DURATION;
      paint();
      // sustained slow frames: draw fewer pixels
      slow = dt > 0.034 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24 && quality > 0.5) {
        quality -= 0.2;
        slow = 0;
        fit();
      }
    };
    sync.current = () => {
      const run = scene && !still && wantsPlay.current && onScreen && !document.hidden;
      if (run && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    const load = async () => {
      film = await loadFilm();
      if (gone) return;
      scene = film.createScene(canvas.current);
      time = still ? film.STILL_AT : 0;
      fit();
      sync.current();
    };

    const loader = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || near) return;
        near = true;
        loader.disconnect();
        load();
      },
      { rootMargin: '500px 0px' },
    );
    const viewer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync.current();
      },
      { threshold: 0.2 },
    );
    const sizer = new ResizeObserver(fit);
    const onVisibility = () => sync.current();
    loader.observe(stage.current);
    viewer.observe(stage.current);
    sizer.observe(stage.current);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      loader.disconnect();
      viewer.disconnect();
      sizer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [still, loadFilm]);

  const toggle = () => {
    wantsPlay.current = !wantsPlay.current;
    setPlaying(wantsPlay.current);
    sync.current();
  };

  return (
    <div ref={stage} className="ocx-film">
      <canvas ref={canvas} role="img" aria-label={copy.filmAlt} />
      <p ref={line} className="ocx-film-line">
        {copy.finale}
      </p>
      {!still && (
        <button type="button" className="ocx-film-toggle" onClick={toggle} aria-label={playing ? 'Pause animation' : 'Play animation'}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      )}
    </div>
  );
}

export function FilmStory({ copy, load }) {
  const [ref, visible] = useReveal({ threshold: 0.12 });
  return (
    <section ref={ref} className={`ocx-section ocx-proposal${visible ? ' is-visible' : ''}`} aria-labelledby="ocx-proposal-title">
      <Film copy={copy} load={load} />
      <div className="ocx-wrap">
        <div className="ocx-proposal-copy">
          <p className="ocx-proposal-kicker">{copy.kicker}</p>
          <h2 id="ocx-proposal-title" className="ocx-proposal-title">
            {copy.title}
          </h2>
          <span className="ocx-proposal-rule" aria-hidden="true" />
          <p className="ocx-proposal-text">{copy.text}</p>
          <p className="ocx-proposal-note">{copy.note}</p>
          <a href="#ocx-shop" className="ocx-btn is-primary">
            <span>{copy.cta}</span>
            <ChevronRight size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}

export default FilmStory;
