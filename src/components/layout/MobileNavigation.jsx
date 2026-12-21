import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ChevronDown, Heart, MapPin, Phone, Sparkles, User, X } from 'lucide-react';
import { MAIN_NAV_ITEMS } from '../../data/navigation.js';
import { BUSINESS_INFO } from '../../data/site.js';
import { useStore } from '../../store/StoreContext.jsx';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { WEDDING_PHOTOS } from '../../data/weddingPhotos.js';
import { SafeImage } from '../common/SafeImage.jsx';
import { SearchBar } from './SearchBar.jsx';
import { columnLinks, useNavCategoryProducts } from './useNavData.js';

function MobileGroup({ item, onClose }) {
  const live = useNavCategoryProducts(item, true);
  return (
    <div className="ltf-mnav-group">
      {item.columns.map((col) => {
        const { links, liveStatus } = columnLinks(col, live);
        return (
          <div key={col.heading} className="ltf-mnav-col">
            <p className="ltf-mnav-colhead">{col.heading}</p>
            {col.cards && (
              <div className="ltf-mnav-photos">
                {col.cards.map((card) => (
                  <Link key={card.to} to={card.to} onClick={onClose} className="ltf-mega-photo">
                    <SafeImage src={WEDDING_PHOTOS[card.image].src} wrapperClassName="ltf-mega-photo-img" />
                    <span className="ltf-mega-photo-text">
                      <span className="ltf-mega-photo-label">{card.label}</span>
                      <span className="ltf-mega-photo-note">{card.note}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <ul className="ltf-mnav-links">
              {links.map((link) => (
                <li key={link.to + link.label}>
                  <Link to={link.to} onClick={onClose} className="ltf-mnav-sublink">
                    {link.label}
                  </Link>
                </li>
              ))}
              {liveStatus === 'loading' && <li className="ltf-mnav-note">Loading…</li>}
              {(liveStatus === 'unavailable' || liveStatus === 'error') && (
                <li className="ltf-mnav-note">This collection isn’t available online right now.</li>
              )}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function MobileNavigation({ open, onClose, onOpenLocationModal }) {
  const { deliveryLocation, wishlist } = useStore();
  const [expandedId, setExpandedId] = useState(null);

  if (!open) return null;

  const toggleGroup = (id) => setExpandedId((prev) => (prev === id ? null : id));

  return (
    <div className="ltf ltf-mnav" role="dialog" aria-modal="true" aria-label="Mobile menu">
      <div className="ltf-mnav-overlay" onClick={onClose} aria-hidden="true" />
      <div className="ltf-mnav-panel">
        <div className="ltf-mnav-top">
          <Link to="/" onClick={onClose}>
            <BrandLogo compact />
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="ltf-mnav-close">
            <X size={20} />
          </button>
        </div>

        <div className="ltf-mnav-tools">
          <SearchBar onNavigate={onClose} />
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenLocationModal();
            }}
            className="ltf-mnav-location"
          >
            <span className="ltf-mnav-location-city">
              <MapPin size={14} className="is-olive" />
              <span>{deliveryLocation.city}</span>
            </span>
            <span className="ltf-mnav-location-postal">{deliveryLocation.postalCode}</span>
          </button>
        </div>

        <nav className="ltf-mnav-list" aria-label="Mobile navigation">
          {MAIN_NAV_ITEMS.map((item) => {
            const isOpen = expandedId === item.id;

            if (!item.hasDropdown) {
              return (
                <div key={item.id} className="ltf-mnav-item">
                  <Link
                    to={item.to}
                    onClick={onClose}
                    className={`ltf-mnav-link${item.isFeaturedHoliday ? ' is-holiday' : ''}`}
                  >
                    {item.isFeaturedHoliday && (
                      <Sparkles size={14} className="ltf-nav-sparkle" />
                    )}

                    <span>{item.label}</span>
                  </Link>
                </div>
              );
            }

            return (
              <div key={item.id} className="ltf-mnav-item">
                <button
                  type="button"
                  onClick={() => toggleGroup(item.id)}
                  aria-expanded={isOpen}
                  className={`ltf-mnav-link${item.isFeaturedHoliday ? ' is-holiday' : ''}`}
                >
                  <span>{item.label}</span>
                  <ChevronDown size={16} className={`ltf-mnav-chevron${isOpen ? ' is-open' : ''}`} />
                </button>
                {isOpen && item.columns && <MobileGroup item={item} onClose={onClose} />}
              </div>
            );
          })}
        </nav>

        <div className="ltf-mnav-bottom">
          <div className="ltf-mnav-tiles">
            <Link to="/events" onClick={onClose} className="ltf-mnav-tile">
              <Briefcase size={16} className="is-olive" />
              <span>Quote</span>
            </Link>
            <Link to="/wishlist" onClick={onClose} className="ltf-mnav-tile">
              <Heart size={16} className="is-olive" />
              <span>Wishlist ({wishlist.length})</span>
            </Link>
            <Link to="/account" onClick={onClose} className="ltf-mnav-tile">
              <User size={16} className="is-olive" />
              <span>Account</span>
            </Link>
          </div>
          <a href={BUSINESS_INFO.phoneHref} className="ltf-mnav-phone">
            <Phone size={14} />
            <span>{BUSINESS_INFO.phone} · CAD ($)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
