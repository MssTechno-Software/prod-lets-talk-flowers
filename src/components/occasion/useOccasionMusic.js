import { useCallback, useEffect, useRef, useState } from 'react';
import { readPrefs, writePrefs } from './occasionMusic.js';

// One <audio> element for the whole site. Pages take turns with it, so two tracks can never sound
// together, and Safari (which unlocks sound per element) keeps it unlocked from page to page.
let shared = null;
// iPhone and iPad keep volume on the hardware buttons and ignore audio.volume: no slider there.
let adjustable = true;
function sharedAudio() {
  if (!shared) {
    shared = new Audio();
    shared.volume = 0.5;
    adjustable = shared.volume === 0.5;
  }
  return shared;
}
// Set when the visitor pauses: other occasion pages then stay quiet too. A fresh page load starts over.
let stoppedByVisitor = false;

const START_DELAY = 900; // lets the hero load first
const FADE_AUTO = 2400;
const FADE_CLICK = 700;
const FADE_OUT = 450;
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];

/**
 * Plays one track on the shared element. `autoplay()` starts it with the page; where the browser
 * holds sound back until the visitor interacts, it starts on their first tap, click or key press.
 */
function createPlayer(src, { volume, muted }, { onStatus, isControl }) {
  const audio = sharedAudio();
  const life = new AbortController();
  const on = (target, type, fn, capture = false) => target.addEventListener(type, fn, { signal: life.signal, capture, passive: true });
  let level = volume;
  let fade = 0; // 0–1, multiplied into the volume
  let frame = 0;
  let wanted = false; // music should be sounding
  let blocked = false; // waiting for the browser's first gesture
  let resumeOnShow = false;
  let touched = false; // the visitor has used the control

  const apply = () => {
    audio.volume = level * fade;
  };
  const fadeTo = (target, ms, done) => {
    cancelAnimationFrame(frame);
    const from = fade;
    const length = Math.max(1, ms * Math.abs(target - from));
    let start = null;
    const step = (now) => {
      start ??= now;
      const p = Math.min(1, (now - start) / length);
      fade = from + (target - from) * p;
      apply();
      if (p < 1) frame = requestAnimationFrame(step);
      else done?.();
    };
    frame = requestAnimationFrame(step);
  };

  const fail = () => {
    wanted = false;
    cancelAnimationFrame(frame);
    audio.pause();
    onStatus('error');
  };

  const start = async (fadeMs) => {
    wanted = true;
    blocked = false;
    if (document.hidden) {
      resumeOnShow = true;
      return;
    }
    if (audio.error) audio.load(); // try again after a failed download
    apply();
    try {
      await audio.play();
      if (!life.signal.aborted && wanted) fadeTo(1, fadeMs);
    } catch (error) {
      if (life.signal.aborted || error.name === 'AbortError') return; // left the page, or paused before it began
      if (error.name === 'NotAllowedError') {
        wanted = false;
        blocked = true;
        onStatus('idle');
      } else {
        fail();
      }
    }
  };

  audio.preload = 'none';
  audio.loop = true;
  audio.muted = muted;
  audio.src = src;
  apply();

  on(audio, 'waiting', () => wanted && onStatus('loading'));
  on(audio, 'playing', () => wanted && onStatus('playing'));
  on(audio, 'error', fail);
  // Paused or resumed from outside the page (media keys, headphones unplugged): follow it.
  on(audio, 'pause', () => {
    if (!wanted || resumeOnShow || audio.error) return;
    wanted = false;
    stoppedByVisitor = true;
    onStatus('paused');
  });
  on(audio, 'play', () => {
    if (wanted) return;
    wanted = true;
    stoppedByVisitor = false;
    fadeTo(1, FADE_CLICK);
  });
  GESTURES.forEach((type) =>
    on(document, type, (event) => blocked && !isControl(event.target) && start(FADE_AUTO), true),
  );
  // Rest while the tab is hidden, and carry on when the visitor comes back.
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      resumeOnShow = wanted;
      audio.pause();
      fade = 0;
    } else if (resumeOnShow) {
      resumeOnShow = false;
      start(FADE_CLICK);
    }
  });

  return {
    autoplay() {
      if (!touched && !stoppedByVisitor) start(FADE_AUTO);
    },
    play() {
      touched = true;
      stoppedByVisitor = false;
      onStatus('loading');
      start(FADE_CLICK);
    },
    pause() {
      touched = true;
      stoppedByVisitor = true;
      wanted = false;
      onStatus('paused');
      fadeTo(0, FADE_OUT, () => audio.pause());
    },
    setVolume(value) {
      level = value;
      apply();
    },
    setMuted(value) {
      audio.muted = value;
    },
    destroy() {
      life.abort();
      cancelAnimationFrame(frame);
      audio.pause();
      audio.removeAttribute('src'); // drops the download and the decoded sound
      audio.load();
    },
  };
}

/** Background music for one page: starts with the page, stops and frees the element when it is left. */
export function useOccasionMusic(src, controlRef) {
  const player = useRef(null);
  const [status, setStatus] = useState('idle'); // idle | loading | playing | paused | error
  const [prefs, setPrefs] = useState(() => readPrefs());

  useEffect(() => {
    const created = createPlayer(src, readPrefs(), {
      onStatus: setStatus,
      isControl: (node) => Boolean(controlRef.current?.contains(node)),
    });
    player.current = created;
    const timer = setTimeout(created.autoplay, START_DELAY);
    return () => {
      clearTimeout(timer);
      created.destroy();
      player.current = null;
    };
  }, [src, controlRef]);

  const toggle = useCallback(() => {
    if (status === 'playing' || status === 'loading') player.current?.pause();
    else player.current?.play();
  }, [status]);

  const update = (next) => {
    setPrefs(next);
    writePrefs(next);
    player.current?.setVolume(next.volume);
    player.current?.setMuted(next.muted);
  };
  const setVolume = (volume) => update({ volume, muted: volume === 0 });
  // Unmuting from silence brings back an audible level.
  const toggleMute = () => update({ volume: prefs.muted && prefs.volume === 0 ? 0.4 : prefs.volume, muted: !prefs.muted });

  // `adjustable` is settled once the first player exists, which is before the slider can show
  return { status, ...prefs, adjustable, toggle, setVolume, toggleMute };
}
