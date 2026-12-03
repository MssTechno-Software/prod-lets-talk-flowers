import { MEDIA } from '../../data/media.js';

export function BrandLogo({ compact = false }) {
  return (
    <span className="ltf-logo">
      <picture>
        <source srcSet={MEDIA.logo.webp} type="image/webp" />
        <img
          src={MEDIA.logo.src}
          alt="Let's Talk Flowers"
          draggable="false"
          width="2172"
          height="724"
          className={`ltf-logo-img${compact ? ' is-compact' : ''}`}
        />
      </picture>
    </span>
  );
}
