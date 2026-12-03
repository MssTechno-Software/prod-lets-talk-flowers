import { useEffect, useState } from 'react';
import { Flower2 } from 'lucide-react';

/**
 * Image with the original site's fallback (flower icon + label) when there is no image or it fails.
 * `webp` = optional WebP copy, served through <picture> with `src` as the fallback.
 */
export function SafeImage({
  src,
  webp,
  alt = '',
  className = '',
  wrapperClassName = '',
  imgStyle,
  loading = 'lazy',
  fetchPriority = 'auto',
  onLoad,
  onError,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const handleLoad = async (event) => {
    const image = event.currentTarget;
    try {
      if (image.decode) await image.decode();
    } catch {
      // decoding can fail for already-displayed images; the image still shows
    }
    onLoad?.();
  };

  const handleError = () => {
    setFailed(true);
    onError?.();
  };

  if (!src || failed) {
    return (
      <div className={`ltf-safeimg-fallback ${wrapperClassName}`}>
        <Flower2 className="ltf-safeimg-icon" />
        <span>{alt || "Let's Talk Flowers"}</span>
      </div>
    );
  }

  const img = (
    <img
      src={src}
      alt={alt}
      loading={loading}
      fetchPriority={fetchPriority}
      decoding="async"
      style={imgStyle}
      onLoad={handleLoad}
      onError={handleError}
      referrerPolicy="no-referrer"
      className={`ltf-safeimg-img ${className}`}
    />
  );

  return (
    <div className={`ltf-safeimg ${wrapperClassName}`}>
      {webp ? (
        <picture>
          <source srcSet={webp} type="image/webp" />
          {img}
        </picture>
      ) : (
        img
      )}
    </div>
  );
}
