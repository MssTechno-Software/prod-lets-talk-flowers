import { useEffect, useRef } from 'react';
import { Heart, ShoppingBag } from 'lucide-react';
import { useStoreEffects } from '../../store/StoreContext.jsx';

/**
 * Fly-to-icon animation from the original site (exact timings and easing):
 *  - Wishlist: button -> screen centre (same size, 400ms) -> hold 1s -> header heart (650ms)
 *  - Shopping bag: button -> header bag icon along an arc (720ms)
 * The header icon "bumps" when the particle lands.
 */
function FlyingParticle({ event, onDone }) {
  const nodeRef = useRef(null);
  const isWishlist = event.type === 'wishlist';
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const el = nodeRef.current;
    if (!el) return undefined;

    const dx = event.endX - event.startX;
    const dy = event.endY - event.startY;
    const cx = window.innerWidth / 2 - event.startX;
    const cy = window.innerHeight / 2 - event.startY;
    const base = 'translate(-50%, -50%)';
    let animation;

    if (isWishlist) {
      const MOVE_TO_CENTER = 400;
      const HOLD = 1000;
      const FLY_TO_HEADER = 650;
      const total = MOVE_TO_CENTER + HOLD + FLY_TO_HEADER;
      const t1 = MOVE_TO_CENTER / total;
      const t2 = (MOVE_TO_CENTER + HOLD) / total;

      animation = el.animate(
        [
          { transform: `${base} translate(0px, 0px) scale(1)`, opacity: 1, offset: 0, easing: 'cubic-bezier(0.22, 0.85, 0.32, 1)' },
          { transform: `${base} translate(${cx}px, ${cy}px) scale(1)`, opacity: 1, offset: t1, easing: 'linear' },
          { transform: `${base} translate(${cx}px, ${cy}px) scale(1)`, opacity: 1, offset: t2, easing: 'cubic-bezier(0.55, 0, 0.35, 1)' },
          { transform: `${base} translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0.25, offset: 1 },
        ],
        { duration: total, easing: 'linear', fill: 'forwards' },
      );
    } else {
      const midX = dx * 0.42;
      const midY = Math.min(dy * 0.5, -60) - 70;
      animation = el.animate(
        [
          { transform: `${base} translate(0px, 0px) scale(1.25) rotate(0deg)`, opacity: 1 },
          { transform: `${base} translate(${midX}px, ${midY}px) scale(1.45) rotate(-14deg)`, opacity: 0.98, offset: 0.45 },
          { transform: `${base} translate(${dx}px, ${dy}px) scale(0.45) rotate(12deg)`, opacity: 0.25 },
        ],
        { duration: 720, easing: 'cubic-bezier(0.22, 0.85, 0.32, 1)', fill: 'forwards' },
      );
    }

    let finished = false;
    animation.onfinish = () => {
      if (finished) return;
      finished = true;
      onDoneRef.current(event.id, event.type);
    };

    return () => {
      animation.onfinish = null;
      animation.cancel();
    };
  }, [event.id, event.type, event.startX, event.startY, event.endX, event.endY, isWishlist]);

  return (
    <div
      ref={nodeRef}
      aria-hidden="true"
      style={{ position: 'fixed', left: `${event.startX}px`, top: `${event.startY}px`, zIndex: 9999, pointerEvents: 'none' }}
    >
      {isWishlist ? (
        <div className="fly-wrap">
          <span className="fly-aura is-wish" />
          <div className="fly-dot is-wish">
            <Heart size={16} fill="currentColor" />
          </div>
        </div>
      ) : (
        <div className="fly-wrap">
          <span className="fly-aura is-bag" />
          {event.imageSrc ? (
            <img src={event.imageSrc} alt="" className="fly-img" />
          ) : (
            <div className="fly-dot is-bag">
              <ShoppingBag size={16} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FlyToIconOverlay() {
  const { flyEvents, removeFlyEvent, triggerBump } = useStoreEffects();
  const doneIdsRef = useRef(new Set());

  const handleDone = (id, type) => {
    if (doneIdsRef.current.has(id)) return;
    doneIdsRef.current.add(id);
    removeFlyEvent(id);
    triggerBump(type);
  };

  if (flyEvents.length === 0) return null;

  return (
    <div className="ltf fly-layer" aria-hidden="true">
      {flyEvents.map((evt) => (
        <FlyingParticle key={evt.id} event={evt} onDone={handleDone} />
      ))}
    </div>
  );
}
