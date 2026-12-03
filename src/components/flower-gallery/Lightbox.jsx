import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

/**
 * Full-screen image viewer. items: [{ src, webp?, title, caption }].
 * Keyboard: ← / → to navigate, Esc to close. Swipe left/right on touch screens.
 */
export function Lightbox({ items, index, onIndex, onClose }) {
  const [closing, setClosing] = useState(false);
  const closeRef = useRef(null);
  const touchX = useRef(null);
  const count = items.length;
  const item = items[index];

  const go = useCallback((step) => onIndex((index + step + count) % count), [index, count, onIndex]);

  const close = useCallback(() => {
    setClosing(true);
    setTimeout(onClose, 220);
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previousFocus?.focus?.();
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && count > 1) go(1);
      else if (e.key === 'ArrowLeft' && count > 1) go(-1);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close, go, count]);

  if (!item) return null;

  return createPortal(
    <div
      className={`fg-lightbox${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} — image ${index + 1} of ${count}`}
      onClick={(e) => e.target === e.currentTarget && close()}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current == null || count < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}
    >
      <button ref={closeRef} type="button" className="fg-lb-close" onClick={close} aria-label="Close image viewer">
        <X size={22} />
      </button>

      {count > 1 && (
        <button type="button" className="fg-lb-nav is-prev" onClick={() => go(-1)} aria-label="Previous image">
          <ChevronLeft size={26} />
        </button>
      )}

      <figure className="fg-lb-figure" key={index}>
        <picture>
          {item.webp && <source srcSet={item.webp} type="image/webp" />}
          <img src={item.src} alt={item.caption ? `${item.title} — ${item.caption}` : item.title} className="fg-lb-img" />
        </picture>
        <figcaption className="fg-lb-caption">
          <span className="fg-lb-title">{item.title}</span>
          {item.caption && <span className="fg-lb-sub">{item.caption}</span>}
          {count > 1 && (
            <span className="fg-lb-count">
              {index + 1} / {count}
            </span>
          )}
        </figcaption>
      </figure>

      {count > 1 && (
        <button type="button" className="fg-lb-nav is-next" onClick={() => go(1)} aria-label="Next image">
          <ChevronRight size={26} />
        </button>
      )}
    </div>,
    document.body,
  );
}
