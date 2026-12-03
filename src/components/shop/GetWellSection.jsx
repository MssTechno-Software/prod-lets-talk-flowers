import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { listProducts } from '../../api/catalog.js';
import { MEDIA } from '../../data/media.js';
import { useAsync } from '../../utils/useAsync.js';
import { SafeImage } from '../common/SafeImage.jsx';
import { ProductCard } from './ProductCard.jsx';

/** BigCommerce category whose products fill this section once it has any. */
const GET_WELL_SOURCE = { path: 'get-well' };

/**
 * "Get Well" section shown below the Love & Romance listing.
 *
 * Live products: read from the BigCommerce Get Well category with the existing catalog
 * loader (read-only, independent of the Love & Romance sort/price filters). As soon as that
 * category has products they are shown here as normal ProductCards — no code change needed.
 *
 * Until then a single temporary display card is shown. It is NOT a product: no price, no id,
 * no cart/wishlist actions — it points shoppers to our florists instead. To retire it, delete
 * GetWellPlaceholderCard (and its fallback below).
 */
export function GetWellSection() {
  const state = useAsync(() => listProducts({ sources: [GET_WELL_SOURCE] }), []);
  const products = state.data?.products ?? [];

  return (
    <section className="getwell-section" aria-labelledby="getwell-title">
      <header className="getwell-head">
        <p className="getwell-kicker">Thoughtful Gestures</p>
        <h2 id="getwell-title" className="getwell-title">Get Well</h2>
        <p className="getwell-desc">
          Bright, uplifting blooms hand-arranged to bring comfort and a little sunshine to someone on the
          mend.
        </p>
      </header>

      <div className="cat-grid">
        {products.length > 0
          ? products.map((product) => <ProductCard key={product.id} product={product} />)
          : !state.loading && <GetWellPlaceholderCard />}
      </div>
    </section>
  );
}

/** Temporary display card (same look as ProductCard) until Get Well products are live. */
function GetWellPlaceholderCard() {
  const image = MEDIA.liliesRoses;
  return (
    <article className="ltf group pc-card getwell-card">
      <div className="pc-content is-ready">
        <div className="pc-media">
          <Link to="/contact-us" className="pc-media-link">
            <SafeImage
              src={image.src}
              webp={image.webp}
              alt="Get well flowers arrangement with lilies and roses"
              loading="lazy"
              wrapperClassName="pc-img-wrap"
              className="pc-img"
            />
          </Link>
          <span className="pc-flag getwell-flag">Coming Soon</span>
        </div>

        <div className="pc-info">
          <Link to="/contact-us" className="pc-title-link">
            <h3 className="pc-title">Get Well Wishes</h3>
          </Link>
          <div className="pc-row">
            <p className="getwell-note">Coming soon online</p>
            <Link to="/contact-us" className="getwell-cta">
              Ask a florist <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default GetWellSection;
