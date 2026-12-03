import { useEffect, useRef } from 'react';
import { CATEGORIES } from '../../data/flower-gallery/flowers.js';

/** Sticky, horizontally scrollable filter pills. */
export function CategoryNav({ active, onSelect }) {
  const listRef = useRef(null);

  // Keep the active pill visible inside the scrolling row (mobile).
  useEffect(() => {
    const list = listRef.current;
    const pill = list?.querySelector('[aria-pressed="true"]');
    if (!list || !pill) return;
    const target = pill.offsetLeft - list.clientWidth / 2 + pill.clientWidth / 2;
    list.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [active]);

  return (
    <nav className="fg-nav" aria-label="Filter the flower collection">
      <div className="fg-nav-inner">
        <div ref={listRef} className="fg-nav-list">
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={active === c.slug}
              className={`fg-pill${active === c.slug ? ' is-active' : ''}`}
              onClick={() => onSelect(c.slug)}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
