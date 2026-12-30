import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ChevronDown, Flower2, Heart, Share2, ShieldCheck, ShoppingBag, Truck, ZoomIn } from 'lucide-react';
import { getProductBySlug, getProductsByIds } from '../api/bigcommerce.js';
import { getAllProducts } from '../api/catalog.js';
import { PageTitle } from '../components/Common.jsx';
import { Seo } from '../seo/Seo.jsx';
import { currentPath, notFoundMeta, productMeta, productTitle } from '../seo/core.js';
import { SafeImage } from '../components/common/SafeImage.jsx';
import { ProductDetailsSkeleton, ProductGridSkeleton } from '../components/common/SkeletonLoader.jsx';
import { Breadcrumbs, EmptyState, ErrorState } from '../components/common/StateFeedback.jsx';
import { ProductCard } from '../components/shop/ProductCard.jsx';
import { FloralAvailabilityNote } from '../components/shop/FloralAvailabilityNote.jsx';
import { initialOptionValues, optionsToInput, ProductOptionFields, validateOptions } from '../components/shop/ProductOptions.jsx';
import { useStore } from '../store/StoreContext.jsx';
import { formatPrice } from '../utils/format.js';
import { useAsync } from '../utils/useAsync.js';

const RECENT_KEY = 'ltf-recent-v1';
const readRecent = () => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

export default function ProductPage() {
  const { slug } = useParams();
  const state = useAsync(() => getProductBySlug(slug), [slug]);

  if (state.loading && !state.data) return <ProductDetailsSkeleton />;
  if (state.error) {
    return (
      <div className="pg-wrap">
        <ErrorState onRetry={state.retry} />
      </div>
    );
  }
  if (!state.data) {
    return (
      <div className="pg-wrap">
        <Seo meta={notFoundMeta(`/product/${slug}`)} />
        <EmptyState
          title="Arrangement Not Found"
          description="This floral arrangement is currently unavailable. Explore our fresh Danforth Ave collections."
          actionLabel="Browse All Flowers"
          actionTo="/shop-all"
        />
      </div>
    );
  }
  // key resets the form when moving between products
  return <ProductDetail key={state.data.id} product={state.data} />;
}

function ProductDetail({ product }) {
  const { addToCart, isInWishlist, isWishlistPending, toggleWishlist, deliveryLocation, cartBusy, notify } = useStore();
  const [quantity, setQuantity] = useState(1);
  const [values, setValues] = useState(() => initialOptionValues(product.options));
  const [errors, setErrors] = useState({});
  const [imageIndex, setImageIndex] = useState(0);
  const [hoverZoom, setHoverZoom] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%');
  const [heartBurst, setHeartBurst] = useState(false);
  const [openAccordion, setOpenAccordion] = useState(product.description.trim() ? 'details' : 'delivery');
  const saved = isInWishlist(product.id);
  const images = product.images.length ? product.images : product.image ? [{ url: product.image, alt: product.imageAlt }] : [];
  const current = images[imageIndex] ?? images[0];
  const category = product.categories[0];

  // Recently viewed (this browser): product ids, newest first.
  const [recentIds] = useState(() => readRecent().filter((id) => id !== product.id).slice(0, 4));
  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify([product.id, ...readRecent().filter((id) => id !== product.id)].slice(0, 8)));
    } catch {
      // storage unavailable
    }
  }, [product.id]);

  const related = useAsync(async () => {
    const all = await getAllProducts();
    return all.filter((p) => p.id !== product.id && Math.abs(p.price - product.price) <= 40).slice(0, 4);
  }, [product.id]);
  const recent = useAsync(() => getProductsByIds(recentIds), [recentIds.join(',')]);

  const paragraphs = useMemo(
    () => product.description.split(/\n{2,}|\r\n\r\n/).map((t) => t.trim()).filter(Boolean),
    [product.description],
  );

  const handleMouseMoveZoom = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin(`${x.toFixed(1)}% ${y.toFixed(1)}%`);
  };

  const handleWishlistClick = async (e) => {
    const added = await toggleWishlist(product, e.currentTarget);
    if (added) {
      setHeartBurst(true);
      setTimeout(() => setHeartBurst(false), 550);
    }
  };

  const handleAddToCart = async (e) => {
    const errs = validateOptions(product.options, values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    await addToCart({
      productId: product.id,
      quantity,
      selectedOptions: optionsToInput(product.options, values),
      name: product.name,
      image: product.image,
      sourceEl: e.currentTarget,
    });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify('Product link copied to clipboard!');
    } catch {
      notify(product.name);
    }
  };

  const accordions = [
    // Only shown when the product has a description (BigCommerce, else src/data/productCopy.js).
    ...(paragraphs.length ? [{ id: 'details', title: 'Arrangement Details', content: paragraphs }] : []),
    {
      id: 'delivery',
      title: 'Delivery Information',
      content: [
        `Delivering to ${deliveryLocation.city} (${deliveryLocation.postalCode}). Handcrafted fresh at 803 Danforth Ave, Toronto with same-day GTA courier delivery. The delivery fee for your address is shown at checkout.`,
      ],
    },
  ];

  return (
    <div className="ltf pg-white animate-fade-up">
      <PageTitle title={productTitle(product)} />
      <Seo meta={productMeta(product)} />
      <div className="pg-wrap is-pdp">
        <Breadcrumbs
          items={[
            category ? { label: category.name, to: currentPath(`/${category.slug}`) } : { label: 'Shop All', to: '/shop-all' },
            { label: product.name },
          ]}
        />

        <div className="pdp-grid">
          {/* LEFT: GALLERY (the product's own BigCommerce photos) */}
          <div className="pdp-gallery">
            {images.length > 1 && (
              <div className="pdp-thumbs no-scrollbar">
                {images.map((img, idx) => {
                  const active = imageIndex === idx;
                  return (
                    <button
                      key={img.url}
                      type="button"
                      onClick={() => setImageIndex(idx)}
                      aria-label={`Show photo ${idx + 1}`}
                      aria-pressed={active}
                      className={`pdp-thumb${active ? ' is-active' : ''}`}
                    >
                      <SafeImage src={img.url} alt={img.alt || `${product.name} — photo ${idx + 1}`} wrapperClassName="pdp-thumb-img" />
                      <span className="pdp-thumb-label">Photo {idx + 1}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pdp-main-col">
              <div
                onMouseEnter={() => setHoverZoom(true)}
                onMouseLeave={() => setHoverZoom(false)}
                onMouseMove={handleMouseMoveZoom}
                className="pdp-main"
              >
                <SafeImage
                  src={current?.url}
                  alt={current?.alt || product.name}
                  loading="eager"
                  fetchPriority="high"
                  imgStyle={hoverZoom ? { transform: 'scale(1.85)', transformOrigin: zoomOrigin } : undefined}
                  wrapperClassName="pdp-main-img"
                  className="pdp-main-img-el"
                />
                {current && (
                  <div className="pdp-zoom-pill">
                    <ZoomIn size={14} className="is-olive" />
                    <span>Photo {imageIndex + 1}</span>
                    <span className="pdp-zoom-hint">· Hover to Zoom</span>
                  </div>
                )}
              </div>
              <div className="pdp-meta">
                <span>{product.sku ? `SKU: ${product.sku}` : ''}</span>
                <span>
                  Photo {images.length ? imageIndex + 1 : 0} of {images.length}
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: PURCHASE COLUMN */}
          <div className="pdp-info">
            <div className="pdp-title-row">
              <div>
                {category && <p className="pdp-kicker">{category.name}</p>}
                <h1 className="pdp-h1">{product.name}</h1>
                <div className="pdp-price-row">
                  <span className="pdp-price tabular-price">{formatPrice(product.price)}</span>
                  <span className="pdp-cad">{product.currency || 'CAD'}</span>
                  {product.compareAt && <s className="pdp-was">{formatPrice(product.compareAt)}</s>}
                </div>
              </div>
              <button type="button" onClick={handleShare} aria-label="Share product" className="pdp-share">
                <Share2 size={16} />
              </button>
            </div>

            {paragraphs[0] && <p className="pdp-short">{paragraphs[0]}</p>}

            <FloralAvailabilityNote />

            {product.inStock ? (
              <div className="pdp-cta-row">
                <button
                  type="button"
                  onClick={handleWishlistClick}
                  disabled={isWishlistPending(product.id)}
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`pdp-wish${saved ? ' is-saved' : ''}`}
                >
                  {heartBurst && <span aria-hidden="true" className="pdp-wish-ring animate-petal-ring" />}
                  <Heart size={20} fill={saved ? 'currentColor' : 'none'} className={heartBurst ? 'animate-heart-pop' : ''} />
                </button>
                <button type="button" onClick={handleAddToCart} disabled={cartBusy} className="pdp-add">
                  <ShoppingBag size={16} />
                  <span>{cartBusy ? 'Adding…' : `Add to Bag · ${formatPrice(product.price * quantity)}`}</span>
                </button>
              </div>
            ) : (
              <p className="pdp-soldout">This arrangement is sold out right now.</p>
            )}

            {product.options.length > 0 && (
              <ProductOptionFields
                options={product.options}
                values={values}
                errors={errors}
                onChange={(updater) => {
                  setValues(updater);
                  setErrors({});
                }}
              />
            )}

            <div>
              <p className="qf-label">Quantity</p>
              <div className="pdp-qty">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                  −
                </button>
                <span className="tabular-price">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">
                  +
                </button>
              </div>
            </div>

            <div className="pdp-trust">
              <div>
                <Flower2 size={20} className="is-olive" />
                <span>Fresh Cut Daily</span>
              </div>
              <div className="is-mid">
                <Truck size={20} className="is-olive" />
                <span>Same-Day GTA</span>
              </div>
              <div>
                <ShieldCheck size={20} className="is-olive" />
                <span>Danforth Florist</span>
              </div>
            </div>

            <div className="pdp-acc">
              {accordions.map((acc) => {
                const isOpen = openAccordion === acc.id;
                return (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion(isOpen ? '' : acc.id)}
                      aria-expanded={isOpen}
                      className="pdp-acc-btn"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown size={16} className={`pdp-acc-chevron${isOpen ? ' is-open' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="pdp-acc-body">
                        {acc.content.map((p) => (
                          <p key={p.slice(0, 40)}>{p}</p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* SIMILAR ARRANGEMENTS (live BigCommerce products in a similar price range) */}
      {(related.loading || related.data?.length > 0) && (
        <section className="pdp-section">
          <h2 className="pdp-h2">You May Also Love</h2>
          {related.data ? (
            <div className="home-grid">
              {related.data.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <ProductGridSkeleton count={4} />
          )}
        </section>
      )}

      {/* RECENTLY VIEWED (this browser) */}
      {recent.data?.length > 0 && (
        <section className="pdp-section is-last">
          <h2 className="pdp-h2">Recently Viewed</h2>
          <div className="home-grid">
            {recent.data.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
