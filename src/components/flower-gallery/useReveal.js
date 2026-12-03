import { useEffect, useRef, useState } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Returns [ref, visible]: `visible` turns true once the element scrolls into view. */
export function useReveal({ threshold = 0.15, rootMargin = '0px 0px -8% 0px' } = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    let done = false;
    const reveal = () => {
      if (done) return;
      done = true;
      setVisible(true);
      cleanup();
    };
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && reveal(), { threshold, rootMargin });
    // Safety net: if the observer is ever late, reveal once any part of the element is on screen,
    // so content can never stay hidden.
    const check = () => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95 && r.bottom > 0 && r.height > 0) reveal();
    };
    const cleanup = () => {
      observer.disconnect();
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
    observer.observe(el);
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
    return cleanup;
  }, [threshold, rootMargin]);

  return [ref, visible];
}

/** Smooth-scrolls to an element (instant when the visitor prefers reduced motion). */
export function scrollToElement(el) {
  el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}
