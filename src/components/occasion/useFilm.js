import { useCallback, useEffect, useRef, useState } from 'react';

// =====================================================
// USE FILM — a silent, looping film that is part of a scene (ProposalScene).
//
// It plays only while its stage is on screen, the tab is visible and the visitor has not paused it.
// Spread `props` on the <video>; it gets the class `is-on` once it has a picture, so it can fade in
// over a still of the same scene. A browser that refuses to play it simply leaves the still.
// =====================================================

export function useFilm(still) {
  const stage = useRef(null);
  const film = useRef(null);
  const onScreen = useRef(false);
  const [playing, setPlaying] = useState(true);
  const [shown, setShown] = useState(false);
  const wanted = useRef(true);
  wanted.current = playing;

  const sync = useCallback(() => {
    const el = film.current;
    if (!el) return;
    if (wanted.current && onScreen.current && !document.hidden) el.play().catch(() => {});
    else el.pause();
  }, []);
  useEffect(sync, [sync, playing]);
  useEffect(() => {
    if (still) return undefined;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry.isIntersecting;
        sync();
      },
      { threshold: 0.3 },
    );
    watcher.observe(stage.current);
    document.addEventListener('visibilitychange', sync);
    return () => {
      watcher.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [still, sync]);

  const props = {
    ref: film,
    className: shown ? 'is-on' : '',
    muted: true,
    loop: true,
    playsInline: true,
    preload: 'auto',
    tabIndex: -1,
    'aria-hidden': true,
    onCanPlay: sync,
    onPlaying: () => setShown(true),
  };
  return { stage, film, playing, setPlaying, props };
}
