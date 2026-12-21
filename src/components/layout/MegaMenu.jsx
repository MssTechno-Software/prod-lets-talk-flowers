import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Flower2,
  Heart,
  Sparkles,
  Truck,
} from 'lucide-react';

import { MEDIA } from '../../data/media.js';
import { WEDDING_PHOTOS } from '../../data/weddingPhotos.js';
import { SafeImage } from '../common/SafeImage.jsx';
import { columnLinks, useNavCategoryProducts } from './useNavData.js';

function LiveNote({ status }) {
  if (status === 'loading') {
    return (
      <li aria-hidden="true" className="ltf-mega-skeletons">
        <span className="skeleton-shimmer" />
        <span className="skeleton-shimmer" />
        <span className="skeleton-shimmer" />
      </li>
    );
  }

  if (status === 'unavailable' || status === 'error') {
    return (
      <li className="ltf-mega-note">
        This collection isn’t available online right now.
      </li>
    );
  }

  return null;
}

export function MegaMenu({ item, onClose }) {
  const live = useNavCategoryProducts(item, true);

  if (!item || !item.columns) return null;

  const colCount = item.columns.length;
  const featured = item.featuredCard;

  const featuredImage = featured?.image
    ? MEDIA[featured.image]
    : featured?.liveImage
      ? {
          src:
            live[featured.liveImage]?.products.find(
              (product) => product.image
            )?.image ?? null,
        }
      : null;

  return (
    <div className="ltf-mega">
      {/* Hover bridge */}
      <div
        className="ltf-mega-bridge"
        aria-hidden="true"
      />

      <div className="ltf-mega-wrap animate-mega-menu">
        {/* This is the actual visible card. Header.jsx uses this element
            to distinguish card clicks from clicks in the surrounding space. */}
        <div className="ltf-mega-card">
          <div className="ltf-mega-accent" />
          <div className="ltf-mega-glow-a" />
          <div className="ltf-mega-glow-b" />

          <div className="ltf-mega-inner">
            {/* Header */}
            <div className="ltf-mega-head">
              <div className="ltf-mega-head-title">
                <span className="ltf-mega-head-icon">
                  <Flower2 size={18} />
                </span>

                <div>
                  <p className="ltf-mega-explore">
                    Explore
                  </p>

                  <h2 className="ltf-mega-h2">
                    {item.label || 'Our Collections'}
                  </h2>
                </div>
              </div>

              {item.to && (
                <Link
                  to={item.to}
                  onClick={onClose}
                  className="ltf-mega-viewall"
                >
                  View All
                  <ArrowRight size={14} />
                </Link>
              )}
            </div>

            {/* Menu Body */}
            <div className="ltf-mega-body">
              <div
                className={`ltf-mega-cols cols-${item.stacked ? 1 : Math.min(
                  colCount,
                  3
                )}${item.stacked && colCount > 1 ? ' is-stacked' : ''}${featured ? ' with-featured' : ''}`}
              >
                {item.columns.map((col, idx) => {
                  const {
                    links,
                    liveStatus,
                    liveEmpty,
                  } = columnLinks(col, live);

                  return (
                    <div
                      key={col.heading}
                      className="animate-mega-column"
                      style={{
                        animationDelay: `${idx * 90}ms`,
                      }}
                    >
                      <div className="ltf-mega-colhead">
                        <span className="ltf-mega-colnum">
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <span className="ltf-mega-collabel">
                          {col.heading}
                        </span>
                      </div>

                      {col.cards && (
                        <div className="ltf-mega-photos">
                          {col.cards.map((card) => (
                            <Link key={card.to} to={card.to} onClick={onClose} className="ltf-mega-photo">
                              <SafeImage
                                src={WEDDING_PHOTOS[card.image].src}
                                wrapperClassName="ltf-mega-photo-img"
                              />
                              <span className="ltf-mega-photo-text">
                                <span className="ltf-mega-photo-label">{card.label}</span>
                                <span className="ltf-mega-photo-note">{card.note}</span>
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}

                      <ul className="ltf-mega-links">
                        {links.map((link) => (
                          <li key={link.to + link.label}>
                            <Link
                              to={link.to}
                              onClick={onClose}
                              className="ltf-mega-link"
                            >
                              <span className="ltf-mega-link-main">
                                <span className="ltf-mega-dot" />
                                {link.label}
                              </span>

                              <span className="ltf-mega-link-side">
                                {link.badge && (
                                  <span className="ltf-mega-badge">
                                    {link.badge}
                                  </span>
                                )}

                                <ArrowRight
                                  size={14}
                                  className="ltf-mega-link-arrow"
                                />
                              </span>
                            </Link>
                          </li>
                        ))}

                        {liveStatus &&
                          liveStatus !== 'ready' && (
                            <LiveNote status={liveStatus} />
                          )}

                        {liveEmpty &&
                          !col.links?.length &&
                          !col.linksAfter?.length && (
                            <li className="ltf-mega-note">
                              More arrangements coming soon.
                            </li>
                          )}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {/* Featured Collection */}
              {featured && (
                <div className="ltf-mega-featured animate-mega-featured">
                  <Link
                    to={featured.to}
                    onClick={onClose}
                    className="ltf-mega-fcard group"
                  >
                    <SafeImage
                      src={featuredImage?.src}
                      webp={featuredImage?.webp}
                      alt={featured.title}
                      wrapperClassName="ltf-mega-fimg"
                      className="ltf-mega-fimg-el"
                    />

                    <div className="ltf-mega-fshade" />
                    <div className="ltf-mega-fframe" />

                    <span className="ltf-mega-fbadge">
                      <Sparkles size={12} />
                      Featured Collection
                    </span>

                    <div className="ltf-mega-fcontent">
                      <h3 className="ltf-mega-ftitle">
                        {featured.title}
                      </h3>

                      <p className="ltf-mega-fsub">
                        {featured.subtitle}
                      </p>

                      <div className="ltf-mega-frow">
                        <span className="ltf-mega-fcta">
                          {featured.cta}
                        </span>

                        <span className="ltf-mega-fbtn">
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </div>
              )}
            </div>

            {/* Trust Information */}
            <div className="ltf-mega-trust">
              <span>
                <Flower2 size={14} className="is-olive" />
                Freshly Handcrafted
              </span>

              <span className="ltf-mega-trust-dot" />

              <span>
                <Truck size={14} className="is-olive" />
                Careful Delivery
              </span>

              <span className="ltf-mega-trust-dot" />

              <span>
                <Heart size={14} className="is-rose" />
                Made With Love
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
