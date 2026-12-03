import { Flower2 } from 'lucide-react';

export const FLORAL_AVAILABILITY_TEXT =
  'All floral arrangements are subject to seasonal and flower availability. Substitutions may be made with flowers of similar style, colour and equal or greater value.';

/** Floral availability / substitution disclaimer shown on every product detail page. */
export function FloralAvailabilityNote() {
  return (
    <div className="pdp-availability-note" role="note" aria-label="Floral availability">
      <Flower2 size={16} strokeWidth={1.8} className="pdp-availability-icon" aria-hidden="true" />
      <p>{FLORAL_AVAILABILITY_TEXT}</p>
    </div>
  );
}
