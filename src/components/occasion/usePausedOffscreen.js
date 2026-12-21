import { useEffect, useState } from 'react';

// True while the tab is hidden or `ref` is scrolled out of view, so decorative motion can stop.
export function usePausedOffscreen(ref) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let onScreen = true;
    const update = () => setPaused(document.hidden || !onScreen);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            onScreen = entry.isIntersecting;
            update();
          });
    observer?.observe(ref.current);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [ref]);

  return paused;
}
