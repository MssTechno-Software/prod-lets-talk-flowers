import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube } from 'react-icons/fa6';
import { FOOTER_COLUMNS } from '../../data/navigation.js';
import { BUSINESS_INFO } from '../../data/site.js';
import { BrandLogo } from '../common/BrandLogo.jsx';

// Global footer (rendered once by App.jsx). The newsletter signup lives only on the homepage.

const SOCIAL_LINKS = [
  { name: 'Instagram', url: 'https://www.instagram.com/letstalkflowers.ca/', Icon: FaInstagram },
  { name: 'Facebook', url: 'https://www.facebook.com/share/1FHuS9HZoh/', Icon: FaFacebookF },
  { name: 'TikTok', url: 'https://www.tiktok.com/@letstalkflower?lang=en', Icon: FaTiktok },
  { name: 'YouTube', url: 'https://www.youtube.com/@LTFCanada', Icon: FaYoutube },
];

// Official brand logos, loaded the same way as on the Contact Us page: Simple Icons CDN in each brand's
// colour, or the brand's own site icon where Simple Icons has no full-colour mark.
// Store links are the same ones used on the Contact Us page.
const DELIVERY_PARTNERS = [
  {
    name: 'Uber Eats',
    href: 'https://www.ubereats.com/ca/store/lets-talk-flowers/OG_4xl_4VAS2xQUpCInJow',
    logo: 'https://cdn.simpleicons.org/ubereats/06C167',
  },
  {
    name: 'SkipTheDishes',
    href: 'https://www.skipthedishes.com/city-flower-shops/toronto',
    logo: 'https://www.google.com/s2/favicons?domain=skipthedishes.com&sz=128',
  },
  {
    name: 'DoorDash',
    href: 'https://www.doordash.com/store/lets-talk-flowers-danforth-ave-toronto-52363083/',
    logo: 'https://cdn.simpleicons.org/doordash/FF3008',
  },
];

const PAYMENT_METHODS = [
  { name: 'Visa', logo: 'https://cdn.simpleicons.org/visa/1A1F71' },
  { name: 'Mastercard', logo: 'https://www.google.com/s2/favicons?domain=mastercard.com&sz=128' },
  { name: 'American Express', logo: 'https://cdn.simpleicons.org/americanexpress/2E77BC' },
  { name: 'Interac', logo: 'https://www.google.com/s2/favicons?domain=interac.ca&sz=128' },
  { name: 'Apple Pay', logo: 'https://cdn.simpleicons.org/applepay/000000' },
];

/** Brand logo image; if the CDN is unreachable, the brand name is shown instead (as on the Contact page). */
function BrandMark({ name, src, className }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="ltf-footer-mark-fallback">{name}</span>;
  return (
    <img
      src={src}
      alt={`${name} logo`}
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

const websiteLabel = BUSINESS_INFO.website.replace(/^https?:\/\//, '');

export function SiteFooter() {
  return (
    <footer className="ltf ltf-footer">
      <div className="ltf-footer-inner">
        {/* Brand + contact */}
        <div className="ltf-footer-top">
          <div className="ltf-footer-brand">
            <Link to="/" className="ltf-footer-logo" aria-label={`${BUSINESS_INFO.brandName} home`}>
              <BrandLogo />
            </Link>
            <p className="ltf-footer-about">
              Family-owned Toronto floral boutique crafting hand-tied bouquets, Christmas Holiday arrangements, bespoke
              wedding florals, and serene sympathy tributes daily.
            </p>
            <div className="ltf-footer-social">
              {SOCIAL_LINKS.map(({ name, url, Icon }) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${name} (opens in a new tab)`}
                  title={name}
                  className="ltf-footer-social-btn"
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          <div className="ltf-footer-visit">
            <h4 className="ltf-footer-h4">Visit the Studio</h4>
            <ul className="ltf-footer-contact">
              <li>
                <MapPin size={16} className="is-gold" />
                <span>{BUSINESS_INFO.address}</span>
              </li>
              <li>
                <Phone size={16} className="is-gold" />
                <a href={BUSINESS_INFO.phoneHref}>{BUSINESS_INFO.phone}</a>
              </li>
              <li>
                <Mail size={16} className="is-gold" />
                <a href={BUSINESS_INFO.emailHref}>{BUSINESS_INFO.email}</a>
              </li>
              <li>
                <Clock size={16} className="is-gold" />
                <span>
                  {BUSINESS_INFO.hours.map((h) => (
                    <span key={h.days} className="ltf-footer-hours">
                      {h.days}: {h.time}
                    </span>
                  ))}
                </span>
              </li>
            </ul>
            <Link to="/christmas-holidays" className="ltf-footer-xmas">
              Shop Christmas Holidays <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Shop / events / boutique / customer care links */}
        <nav className="ltf-footer-cols" aria-label="Footer">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading}>
              <h4 className="ltf-footer-h4">{col.heading}</h4>
              <ul className="ltf-footer-list">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Delivery partners */}
        <div className="ltf-footer-partners">
          <div>
            <h4 className="ltf-footer-h4">Delivery Partners</h4>
            <p className="ltf-footer-partners-sub">Also available for delivery through</p>
          </div>
          <ul className="ltf-footer-partner-list">
            {DELIVERY_PARTNERS.map(({ name, href, logo }) => (
              <li key={name}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ltf-footer-partner"
                  aria-label={`Order on ${name} (opens in a new tab)`}
                  title={`Order on ${name}`}
                >
                  <BrandMark name={name} src={logo} className="ltf-footer-partner-logo" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Copyright + payments */}
        <div className="ltf-footer-bottom">
          <p>
            © {new Date().getFullYear()} {BUSINESS_INFO.brandName} · Toronto, Ontario, Canada ·{' '}
            <a href={BUSINESS_INFO.website} target="_blank" rel="noopener noreferrer" className="ltf-footer-site">
              {websiteLabel}
            </a>
            {' · '}
            <Link to="/policies/privacy-policy" className="ltf-footer-site">
              Privacy Policy
            </Link>
          </p>
          <ul className="ltf-footer-pay" aria-label="Accepted payment methods">
            {PAYMENT_METHODS.map(({ name, logo }) => (
              <li key={name} className="ltf-footer-pay-card" title={name}>
                <BrandMark name={name} src={logo} className="ltf-footer-pay-logo" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
