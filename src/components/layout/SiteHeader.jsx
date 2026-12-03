import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Headset,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  Phone,
} from 'lucide-react';

import { MAIN_NAV_ITEMS } from '../../data/navigation.js';
import { useStore } from '../../store/StoreContext.jsx';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { SearchBar } from './SearchBar.jsx';
import { MegaMenu } from './MegaMenu.jsx';
import { MobileNavigation } from './MobileNavigation.jsx';
import { DeliveryLocationModal } from './DeliveryLocationModal.jsx';

function CanadaFlagIcon() {
  return (
    <svg
      width="20"
      height="14"
      viewBox="0 0 24 16"
      fill="none"
      aria-hidden="true"
      className="ltf-flag"
    >
      <rect width="24" height="16" fill="#FFFFFF" />
      <rect width="6" height="16" fill="#D52B1E" />
      <rect x="18" width="6" height="16" fill="#D52B1E" />
      <path
        d="M12 3.2L12.8 5.6L14.5 5L13.7 7.4L15.4 8L14.8 9L15.5 9.8L13.3 9.7L13.6 11.1L12.4 10.9V13H11.6V10.9L10.4 11.1L10.7 9.7L8.5 9.8L9.2 9L8.6 8L10.3 7.4L9.5 5L11.2 5.6L12 3.2Z"
        fill="#D52B1E"
      />
    </svg>
  );
}

export function SiteHeader() {
  const {
    deliveryLocation,
    cartSummary,
    wishlist,
    customer,
    headerWishlistRef,
    headerCartRef,
    wishlistBump,
    cartBump,
  } = useStore();

  const location = useLocation();

  const [activeMenuId, setActiveMenuId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const headerRef = useRef(null);
  const hoverTimeoutRef = useRef(null);

  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeoutRef.current) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  }, []);

  const closeMegaMenu = useCallback(() => {
    clearHoverTimeout();
    setActiveMenuId(null);
  }, [clearHoverTimeout]);

  // Close menus when the route changes.
  useEffect(() => {
    closeMegaMenu();
    setMobileOpen(false);
    setMobileSearchOpen(false);
  }, [location.pathname, location.search, closeMegaMenu]);

  // Close when clicking outside the actual white mega-menu card.
  // The surrounding .ltf-mega wrapper can cover the full viewport width,
  // so it must NOT be treated as part of the clickable card.
  useEffect(() => {
    if (!activeMenuId) return undefined;

    const handleOutsidePointer = (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const clickedInsideCard = target.closest('.ltf-mega-card');
      const clickedDropdownTrigger = target.closest('.ltf-nav-dropdown');

      if (clickedInsideCard || clickedDropdownTrigger) return;

      closeMegaMenu();
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') closeMegaMenu();
    };

    document.addEventListener('pointerdown', handleOutsidePointer, true);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer, true);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [activeMenuId, closeMegaMenu]);

  useEffect(() => {
    return () => clearHoverTimeout();
  }, [clearHoverTimeout]);

  const handleMouseEnter = (id, hasDropdown) => {
    clearHoverTimeout();
    setActiveMenuId(hasDropdown ? id : null);
  };

  const handleMouseLeaveHeader = (event) => {
    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      headerRef.current?.contains(nextTarget)
    ) {
      return;
    }

    clearHoverTimeout();
    hoverTimeoutRef.current = window.setTimeout(() => {
      setActiveMenuId(null);
      hoverTimeoutRef.current = null;
    }, 180);
  };

  const activeNavItem =
    MAIN_NAV_ITEMS.find((item) => item.id === activeMenuId) || null;

  const shortCity =
    deliveryLocation?.city?.split(' (')[0] || 'Toronto';

  const cartCount = cartSummary.count;
  const wishlistCount = wishlist.length;

  return (
    <>
      <header
        ref={headerRef}
        onMouseLeave={handleMouseLeaveHeader}
        className="ltf ltf-header"
      >
        {/* TOP HEADER */}
        <div className="ltf-header-top">
          <div className="ltf-header-row">
            {/* BRAND AND LOCATION */}
            <div className="ltf-header-left">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="ltf-menu-btn"
              >
                <Menu size={20} />
              </button>

              <Link
                to="/"
                aria-label="Let's Talk Flowers Home"
                className="ltf-header-logo"
              >
                <BrandLogo />
              </Link>

              <button
                type="button"
                onClick={() => {
                  closeMegaMenu();
                  setLocationModalOpen(true);
                }}
                className="ltf-location-btn"
              >
                <CanadaFlagIcon />
                <span className="ltf-location-city">{shortCity}</span>
                <ChevronDown size={14} className="ltf-location-chevron" />
              </button>
            </div>

            {/* DESKTOP SEARCH */}
            <div className="ltf-header-search">
              <SearchBar />
            </div>

            {/* HEADER ACTIONS */}
            <div className="ltf-header-actions">
              <Link to="/contact-us" className="ltf-contact-btn">
                <Phone size={16} />
                <span>Contact Us</span>
              </Link>

              {/* Mobile-only (<768px) compact Contact Us icon; hidden via CSS on tablet/desktop */}
              <Link
                to="/contact-us"
                onClick={closeMegaMenu}
                aria-label="Contact Us"
                title="Contact Us"
                className="ltf-icon-btn ltf-icon-contact"
              >
                <Headset size={19} strokeWidth={1.8} />
              </Link>

              <button
                type="button"
                onClick={() => {
                  closeMegaMenu();
                  setMobileSearchOpen((prev) => !prev);
                }}
                aria-label="Search flowers"
                className="ltf-icon-btn ltf-icon-search"
              >
                <Search size={16} />
              </button>

              <Link
                ref={headerWishlistRef}
                to="/wishlist"
                aria-label={`Wishlist, ${wishlistCount} items`}
                className={`ltf-icon-btn ltf-icon-wishlist${
                  wishlistBump ? ' animate-wishlist-bump is-bumping' : ''
                }`}
              >
                <Heart
                  size={19}
                  strokeWidth={1.8}
                  className={wishlistCount > 0 ? 'ltf-heart-filled' : ''}
                />
                {wishlistCount > 0 && (
                  <span className="ltf-icon-badge is-rose">{wishlistCount}</span>
                )}
              </Link>

              <Link
                ref={headerCartRef}
                to="/cart"
                aria-label={`Shopping Bag, ${cartCount} items`}
                className={`ltf-icon-btn ltf-icon-cart${
                  cartBump ? ' animate-icon-bump is-bumping' : ''
                }`}
              >
                <ShoppingBag size={19} strokeWidth={1.8} />
                {cartCount > 0 && (
                  <span className="ltf-icon-badge is-olive">{cartCount}</span>
                )}
              </Link>

              <Link
                to="/account"
                aria-label={customer ? `Account (${customer.firstName})` : 'Account'}
                className="ltf-icon-btn ltf-icon-account"
              >
                <User size={19} strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          {/* MOBILE SEARCH */}
          {mobileSearchOpen && (
            <div className="ltf-header-mobile-search">
              <SearchBar onNavigate={() => setMobileSearchOpen(false)} />
            </div>
          )}
        </div>

        {/* MAIN NAVIGATION */}
        <nav aria-label="Main navigation" className="ltf-nav">
          <div className="ltf-nav-inner">
            <ul className="ltf-nav-list">
              {MAIN_NAV_ITEMS.map((item) => {
                const isOpen = activeMenuId === item.id;
                const isCurrent =
                  location.pathname === item.to ||
                  (item.to !== '/' && location.pathname.startsWith(`${item.to}/`));

                if (!item.hasDropdown) {
                  const holidayClass = item.isFeaturedHoliday ? ' is-holiday' : '';
                  const currentClass = isCurrent ? ' is-current' : '';

                  return (
                    <li
                      key={item.id}
                      onMouseEnter={() => handleMouseEnter(item.id, false)}
                    >
                      <Link
                        to={item.to}
                        onClick={closeMegaMenu}
                        className={`ltf-nav-link${currentClass}${holidayClass}`}
                      >
                        {item.isFeaturedHoliday && (
                          <Sparkles size={14} className="ltf-nav-sparkle" />
                        )}
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                }

                const stateClass =
                  isOpen || isCurrent
                    ? ' is-current'
                    : item.isFeaturedHoliday
                      ? ' is-holiday'
                      : '';

                return (
                  <li
                    key={item.id}
                    onMouseEnter={() => handleMouseEnter(item.id, true)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        clearHoverTimeout();
                        setActiveMenuId((prev) =>
                          prev === item.id ? null : item.id
                        );
                      }}
                      aria-expanded={isOpen}
                      aria-haspopup="true"
                      className={`ltf-nav-link ltf-nav-dropdown${stateClass}`}
                    >
                      {item.isFeaturedHoliday && (
                        <Sparkles size={14} className="ltf-nav-sparkle" />
                      )}
                      <span>{item.label}</span>
                      <ChevronDown
                        size={14}
                        className={`ltf-nav-chevron${isOpen ? ' is-open' : ''}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>

            <Link
              to="/gift-cards"
              onClick={closeMegaMenu}
              className="ltf-nav-giftcards"
            >
              Floral Gift Cards
              <span className="ltf-nav-arrow">→</span>
            </Link>
          </div>
        </nav>

        {/* MEGA MENU */}
        {activeNavItem && (
          <div
            onMouseEnter={clearHoverTimeout}
            onMouseLeave={handleMouseLeaveHeader}
          >
            <MegaMenu item={activeNavItem} onClose={closeMegaMenu} />
          </div>
        )}
      </header>

      {/* MOBILE NAVIGATION */}
      <MobileNavigation
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onOpenLocationModal={() => setLocationModalOpen(true)}
      />

      {/* DELIVERY LOCATION */}
      <DeliveryLocationModal
        open={locationModalOpen}
        onClose={() => setLocationModalOpen(false)}
      />
    </>
  );
}
