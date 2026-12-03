import { Expand } from 'lucide-react';
import { getImage } from '../../data/flower-gallery/assets.js';

/**
 * A Flower Gallery photograph by asset key (see data/flower-gallery/assets.js).
 *   fit="cover"   fills its frame (frame size comes from CSS)            — main photos
 *   fit="natural" keeps the photo's own proportions, never cropped       — variety charts with labels
 * With `onOpen`, the image is a button that opens the lightbox.
 */
export function GalleryImage({ imageKey, alt, className = '', fit = 'cover', loading = 'lazy', onOpen, children }) {
  const { src, width, height } = getImage(imageKey);
  const frameStyle = fit === 'natural' ? { aspectRatio: `${width} / ${height}` } : undefined;

  const content = (
    <>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding="async"
        className={`fg-img-el is-${fit}`}
      />
      {onOpen && (
        <span className="fg-img-zoom" aria-hidden="true">
          <Expand size={16} />
        </span>
      )}
      {children}
    </>
  );

  return onOpen ? (
    <button
      type="button"
      className={`fg-img is-zoomable ${className}`}
      style={frameStyle}
      onClick={onOpen}
      aria-label={`View larger: ${alt}`}
    >
      {content}
    </button>
  ) : (
    <div className={`fg-img ${className}`} style={frameStyle}>
      {content}
    </div>
  );
}
