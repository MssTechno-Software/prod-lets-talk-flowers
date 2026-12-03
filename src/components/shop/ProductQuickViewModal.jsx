import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, ShoppingBag, X } from 'lucide-react';
import { getProductBySlug } from '../../api/bigcommerce.js';
import { useStore } from '../../store/StoreContext.jsx';
import { formatPrice } from '../../utils/format.js';
import { SafeImage } from '../common/SafeImage.jsx';
import { SkeletonBox } from '../common/SkeletonLoader.jsx';
import { optionsToInput, initialOptionValues, missingRequired, ProductOptionFields } from './ProductOptions.jsx';

/**
 * Quick View from the original site. Opens with the card's data, then loads the full BigCommerce
 * product (SKU, options, description) so required options can be chosen before adding to the cart.
 */
export function ProductQuickViewModal() {
  const {
    quickViewProduct: cardProduct,
    setQuickViewProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    isWishlistPending,
    cartBusy,
  } = useStore();

  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState('idle');
  const [qty, setQty] = useState(1);
  const [values, setValues] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (!cardProduct) return undefined;
    let cancelled = false;
    setDetail(null);
    setQty(1);
    setError('');
    setStatus('loading');
    getProductBySlug(cardProduct.slug)
      .then((p) => {
        if (cancelled) return;
        setDetail(p);
        setValues(initialOptionValues(p?.options ?? []));
        setStatus(p ? 'ready' : 'missing');
      })
      .catch(() => !cancelled && setStatus('error'));
    return () => {
      cancelled = true;
    };
  }, [cardProduct]);

  useEffect(() => {
    if (!cardProduct) return undefined;
    const onKey = (e) => e.key === 'Escape' && setQuickViewProduct(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cardProduct, setQuickViewProduct]);

  if (!cardProduct) return null;

  const product = detail ?? cardProduct;
  const saved = isInWishlist(product.id);
  const options = detail?.options ?? [];
  const close = () => setQuickViewProduct(null);

  const handleAdd = async (e) => {
    const missing = missingRequired(options, values);
    if (missing.length) {
      setError(`Please choose: ${missing.map((o) => o.name).join(', ')}.`);
      return;
    }
    setError('');
    const ok = await addToCart({
      productId: product.id,
      quantity: qty,
      selectedOptions: optionsToInput(options, values),
      name: product.name,
      image: product.image,
      sourceEl: e.currentTarget,
    });
    if (ok) close();
  };

  return (
    <div className="ltf qv-backdrop" role="dialog" aria-modal="true" aria-labelledby="quickview-title" onClick={close}>
      <div className="qv-card animate-fade-up" onClick={(e) => e.stopPropagation()}>
        <div className="qv-media">
          <SafeImage src={product.image} alt={product.imageAlt || product.name} wrapperClassName="qv-img" />
        </div>

        <div className="qv-body">
          <button type="button" onClick={close} aria-label="Close quick view" className="qv-close">
            <X size={20} />
          </button>

          <div className="qv-top">
            {detail?.sku ? (
              <p className="qv-sku">SKU: {detail.sku}</p>
            ) : (
              status === 'loading' && <SkeletonBox className="sk-h3" style={{ width: 96 }} />
            )}
            <h2 id="quickview-title" className="qv-title">
              {product.name}
            </h2>
            <p className="qv-price tabular-price">
              {formatPrice(product.price)} <span className="qv-cad">{product.currency || 'CAD'}</span>
              {product.compareAt && <s className="qv-was">{formatPrice(product.compareAt)}</s>}
            </p>
            {product.description && <p className="qv-desc">{product.description}</p>}

            {status === 'loading' && (
              <div className="qv-opts-loading" aria-hidden="true">
                <SkeletonBox className="sk-h4" style={{ width: 112 }} />
                <SkeletonBox className="sk-h10 sk-r12" style={{ width: '100%' }} />
              </div>
            )}
            {status === 'error' && (
              <p className="qv-error" role="alert">
                Product options couldn’t be loaded. You can still view the full details.
              </p>
            )}
            {options.length > 0 && <ProductOptionFields options={options} values={values} onChange={setValues} compact />}
            {!product.inStock && <p className="qv-error">This arrangement is currently sold out.</p>}
            {error && (
              <p className="qv-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="qv-actions">
            <div className="qv-row">
              <div className="qv-qty">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                  −
                </button>
                <span className="tabular-price">{qty}</span>
                <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity">
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                disabled={cartBusy || !product.inStock || status === 'loading'}
                className="qv-add"
              >
                <ShoppingBag size={16} />
                <span>{cartBusy ? 'Adding…' : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={(e) => toggleWishlist(product, e.currentTarget)}
                disabled={isWishlistPending(product.id)}
                aria-pressed={saved}
                aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`qv-wish${saved ? ' is-saved' : ''}`}
              >
                <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>

            <Link to={`/product/${product.slug}`} onClick={close} className="qv-more">
              <span>View All Photos &amp; Details</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
