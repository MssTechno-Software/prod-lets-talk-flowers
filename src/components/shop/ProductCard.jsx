import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Heart, Loader2, ShoppingBag } from 'lucide-react';
import { useStore } from '../../store/StoreContext.jsx';
import { formatPrice } from '../../utils/format.js';
import { SafeImage } from '../common/SafeImage.jsx';

/**
 * Product card from the original site, fed by a BigCommerce product (see mapProduct in api/bigcommerce.js).
 * Quick add puts the product straight in the BigCommerce cart; products with required options
 * (or sold out ones) open Quick View instead so the shopper can choose first.
 */
export function ProductCard({ product, loading = 'lazy', fetchPriority = 'auto' }) {
  const { addToCart, toggleWishlist, isInWishlist, isWishlistPending, setQuickViewProduct, cartBusy } = useStore();
  const [heartBurst, setHeartBurst] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(!product?.image);
  const [addState, setAddState] = useState('idle'); // idle | adding | added (this card's button only)

  const saved = isInWishlist(product.id);
  const pending = isWishlistPending(product.id);
  const href = `/product/${product.slug}`;

  useEffect(() => {
    setImageLoaded(!product?.image);
  }, [product?.image]);

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = await toggleWishlist(product, e.currentTarget);
    if (added) {
      setHeartBurst(true);
      setTimeout(() => setHeartBurst(false), 550);
    }
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.hasRequiredOptions || !product.inStock) {
      setQuickViewProduct(product);
      return;
    }
    setAddState('adding');
    // Existing BigCommerce add-to-cart (StoreContext): shows its own success / error notice.
    const ok = await addToCart({
      productId: product.id,
      quantity: 1,
      name: product.name,
      image: product.image,
      sourceEl: e.currentTarget,
    });
    setAddState(ok ? 'added' : 'idle');
    if (ok) setTimeout(() => setAddState('idle'), 1600);
  };

  const needsChoice = product.hasRequiredOptions || !product.inStock;
  const addLabel = !product.inStock ? 'View' : product.hasRequiredOptions ? 'Options' : addState === 'added' ? 'Added' : 'Add';
  const AddIcon = addState === 'adding' ? Loader2 : addState === 'added' ? Check : ShoppingBag;

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewProduct(product);
  };

  return (
    <article className="ltf group pc-card">
      {/* PRODUCT CARD SKELETON (until the photo has loaded) */}
      {!imageLoaded && (
        <div className="pc-skel" aria-hidden="true">
          <div className="pc-skel-img">
            <div className="pc-skel-dot" />
          </div>
          <div className="pc-skel-body">
            <div className="pc-skel-line" style={{ width: '75%' }} />
            <div className="pc-skel-line" style={{ width: '50%' }} />
            <div className="pc-skel-row">
              <div className="pc-skel-price" />
              <div className="pc-skel-btn" />
            </div>
          </div>
        </div>
      )}

      <div className={`pc-content${imageLoaded ? ' is-ready' : ''}`} aria-hidden={!imageLoaded}>
        <div className="pc-media">
          <Link to={href} className="pc-media-link" tabIndex={imageLoaded ? 0 : -1}>
            <SafeImage
              src={product.image}
              alt={product.imageAlt || product.name}
              loading={loading}
              fetchPriority={fetchPriority}
              wrapperClassName="pc-img-wrap"
              className="pc-img"
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageLoaded(true)}
            />
          </Link>

          {!product.inStock && <span className="pc-flag">Sold out</span>}
          {product.inStock && product.compareAt && <span className="pc-flag is-sale">Sale</span>}

          <button
            type="button"
            onClick={handleToggleWishlist}
            disabled={pending}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`pc-wish${saved ? ' is-saved' : ''}`}
          >
            <Heart
              size={17}
              className={`pc-wish-icon${saved ? ' is-filled' : ''}${heartBurst ? ' is-burst' : ''}`}
            />
          </button>

          <button type="button" onClick={handleQuickView} aria-label={`Quick view ${product.name}`} className="pc-quick">
            <Eye size={17} />
          </button>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={cartBusy}
            aria-busy={addState === 'adding'}
            aria-label={
              !product.inStock
                ? `View ${product.name} (sold out)`
                : product.hasRequiredOptions
                  ? `Choose options for ${product.name}`
                  : `Add ${product.name} to shopping bag`
            }
            className={`pc-add${addState !== 'idle' ? ` is-${addState}` : ''}${needsChoice ? ' is-choice' : ''}`}
          >
            <AddIcon size={16} strokeWidth={2} className="pc-add-icon" aria-hidden="true" />
            <span className="pc-add-label">
              {addLabel}
              {addLabel === 'Add' && <span className="pc-add-more"> to Bag</span>}
            </span>
          </button>
        </div>

        <div className="pc-info">
          <Link to={href} className="pc-title-link" tabIndex={imageLoaded ? 0 : -1}>
            <h3 className="pc-title">{product.name}</h3>
          </Link>
          <div className="pc-row">
            <p className="pc-price tabular-price">
              {formatPrice(product.price)}
              {product.compareAt && <s className="pc-was">{formatPrice(product.compareAt)}</s>}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
export default ProductCard;
