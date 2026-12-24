import { useEffect, useRef, useState } from 'react';
import { Music2, Pause, Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import { useOccasionMusic } from './useOccasionMusic.js';
import '../../styles/occasion-music.css';

// =====================================================
// OCCASION MUSIC CONTROL — the page's track starts by itself (useOccasionMusic.js explains how
// browsers limit that); this is where the visitor pauses, mutes or turns it down.
//
// It rests as a slim tab in the right-hand page margin, clear of text, buttons and product cards.
// The tab opens the player; the player folds back after a few seconds without use, or on a click elsewhere.
// =====================================================

const STATUS_TEXT = {
  idle: 'Play music',
  loading: 'Loading music…',
  playing: 'Now playing',
  paused: 'Paused',
  error: 'Tap to try again',
};
const FOLD_AFTER = 5000;
const isNarrow = () => window.matchMedia('(max-width: 1023px)').matches;

function Equalizer() {
  return (
    <span className="omx-eq" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export function OccasionMusic({ occasion, track }) {
  const root = useRef(null);
  const playButton = useRef(null);
  const introduced = useRef(false);
  const { status, volume, muted, adjustable, toggle, setVolume, toggleMute } = useOccasionMusic(track.src, root);
  const [open, setOpen] = useState(() => !isNarrow());

  const active = status === 'playing' || status === 'loading';
  const silent = muted || volume === 0;
  const level = silent ? 0 : Math.round(volume * 100);
  const statusText = active && silent ? 'Muted' : STATUS_TEXT[status];
  const VolumeIcon = silent ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  // The first notes bring the player into view once. Phones and tablets have no room to spare: the moving tab is enough.
  useEffect(() => {
    if (status !== 'playing' || introduced.current) return;
    introduced.current = true;
    if (!isNarrow()) setOpen(true);
  }, [status]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = setInterval(() => {
      const el = root.current;
      const inUse = el?.querySelector(':focus-visible') || (el?.querySelector('.omx-bar:hover') && window.matchMedia('(hover: hover)').matches);
      if (!inUse) setOpen(false);
    }, FOLD_AFTER);
    const onPointerDown = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      clearInterval(timer);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, status, volume, muted]);

  const unfold = () => {
    setOpen(true);
    requestAnimationFrame(() => playButton.current?.focus({ preventScroll: true }));
  };

  return (
    <aside
      ref={root}
      className={`omx is-${occasion} is-${status}${open ? ' is-open' : ''}${silent ? ' is-muted' : ''}`}
      aria-label="Background music"
    >
      <button type="button" className="omx-tab" onClick={unfold} aria-expanded={open} aria-label={`Music controls. ${statusText}: ${track.title}`}>
        {active && !silent && <Equalizer />}
        {active && silent && <VolumeX size={17} />}
        {!active && (status === 'idle' ? <Music2 size={17} /> : <Play size={15} fill="currentColor" strokeWidth={0} />)}
      </button>

      <div className="omx-bar">
        <button ref={playButton} type="button" className="omx-play" onClick={toggle} aria-label={active ? `Pause music: ${track.title}` : `Play music: ${track.title}`}>
          {active ? <Pause size={17} fill="currentColor" strokeWidth={0} /> : <Play size={17} fill="currentColor" strokeWidth={0} />}
          <Music2 className="omx-note" size={12} />
        </button>
        <span className="omx-text">
          <b>{statusText}</b>
          <i>{track.title}</i>
        </span>
        {status !== 'idle' && (
          <>
            <Equalizer />
            <button type="button" className="omx-mute" onClick={toggleMute} aria-pressed={silent} aria-label={silent ? 'Unmute music' : 'Mute music'}>
              <VolumeIcon size={18} />
            </button>
            {adjustable && (
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={level}
                onChange={(e) => setVolume(Number(e.target.value) / 100)}
                style={{ '--level': `${level}%` }}
                aria-label="Music volume"
              />
            )}
          </>
        )}
      </div>

      <span className="omx-sr" role="status">
        {status === 'error' ? 'The music could not be loaded.' : status === 'idle' || status === 'loading' ? '' : statusText}
      </span>
    </aside>
  );
}

export default OccasionMusic;
