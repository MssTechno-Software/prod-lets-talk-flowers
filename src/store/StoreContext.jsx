import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as bc from '../api/bigcommerce.js';
import { DELIVERY_LOCATIONS } from '../data/navigation.js';
import { formatDate } from '../utils/format.js';

// Shared shopping state.
//  - Cart: a real BigCommerce cart (its id is remembered in the browser).
//  - Customer: real BigCommerce customer login (session token kept in the browser).
//  - Wishlist: signed in  -> the customer's BigCommerce wishlist (saved on their account);
//              guest      -> this browser only (localStorage). Guest items are added to the
//                            account wishlist when the shopper signs in.
//  - Delivery location: this browser only.

const CART_KEY = 'ltf-cart-id';
const LOCAL_KEY = 'ltf-local-v2';

const loadLocal = () => {
  const defaults = { wishlist: [], location: DELIVERY_LOCATIONS[0] };
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_KEY)) ?? {};
    // Older saves kept only a city name.
    const location =
      saved.location ?? DELIVERY_LOCATIONS.find((l) => l.city === saved.city) ?? defaults.location;
    return { wishlist: Array.isArray(saved.wishlist) ? saved.wishlist : [], location };
  } catch {
    return defaults;
  }
};

const pathToSlug = (path = '') => path.replace(/^\/+|\/+$/g, '');

function describeOption(o) {
  switch (o.__typename) {
    case 'CartSelectedDateFieldOption':
      return { name: o.name, value: formatDate(o.date.utc.slice(0, 10)) };
    case 'CartSelectedTextFieldOption':
    case 'CartSelectedMultiLineTextFieldOption':
      return { name: o.name, value: o.text };
    case 'CartSelectedNumberFieldOption':
      return { name: o.name, value: String(o.number) };
    default:
      return { name: o.name, value: o.value };
  }
}

function summarize(cart) {
  if (!cart) return { lines: [], count: 0, subtotal: 0, discount: 0, currency: 'CAD', isTaxIncluded: false };
  const items = [...cart.lineItems.physicalItems, ...cart.lineItems.digitalItems];
  return {
    lines: items.map((i) => ({
      lineId: i.entityId,
      productId: i.productEntityId,
      variantId: i.variantEntityId,
      name: i.name,
      slug: pathToSlug(i.path),
      image: i.image?.url ?? null,
      qty: i.quantity,
      price: i.salePrice.value,
      total: i.extendedSalePrice.value,
      options: (i.selectedOptions ?? []).map(describeOption),
      selectedOptions: i.selectedOptions ?? [],
    })),
    count: cart.lineItems.totalQuantity,
    subtotal: cart.amount.value,
    discount: cart.discountedAmount.value,
    currency: cart.currencyCode,
    isTaxIncluded: cart.isTaxIncluded,
  };
}

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/** Promo codes applied to a cart's checkout ([] if none or it can't be read). */
const appliedCouponCodes = (cartId) =>
  cartId
    ? bc
        .getCheckoutShipping(cartId)
        .then((co) => (co?.coupons ?? []).map((c) => c.code))
        .catch(() => [])
    : Promise.resolve([]);

/**
 * Signing in can move the bag to the customer's account cart (a different cart id). Promo codes
 * belong to the old cart, so apply them to the new one; BigCommerce re-checks each code for the
 * signed-in customer. Returns the codes that could not be carried over.
 */
async function carryOverCoupons(codes, newCartId) {
  if (!codes.length) return [];
  const present = await appliedCouponCodes(newCartId);
  const failed = [];
  for (const code of codes) {
    if (present.some((p) => p.toUpperCase() === code.toUpperCase())) continue;
    try {
      await bc.applyCoupon(newCartId, code);
    } catch {
      failed.push(code);
    }
  }
  return failed;
}

const StoreContext = createContext(null);
const StoreEffectsContext = createContext(null);

export function StoreProvider({ children }) {
  const [local, setLocal] = useState(loadLocal);
  const [cartId, setCartIdState] = useState(() => localStorage.getItem(CART_KEY));
  const [cart, setCart] = useState(null);
  const [cartLoading, setCartLoading] = useState(Boolean(cartId));
  const [cartBusy, setCartBusy] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Account wishlist (BigCommerce) — only while signed in.
  const [accountWishlist, setAccountWishlist] = useState(null); // { id, items: [{itemId, productId}] } | null
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [wishlistPending, setWishlistPending] = useState([]); // product ids being saved

  // Header icons: targets for the fly-to-icon animation and the "bump" when something lands.
  const headerWishlistRef = useRef(null);
  const headerCartRef = useRef(null);
  const [wishlistBump, setWishlistBump] = useState(false);
  const [cartBump, setCartBump] = useState(false);
  const [flyEvents, setFlyEvents] = useState([]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(local));
    } catch {
      // storage full or blocked: keep working in memory
    }
  }, [local]);

  const setCartId = useCallback((id) => {
    if (id) localStorage.setItem(CART_KEY, id);
    else localStorage.removeItem(CART_KEY);
    setCartIdState(id);
  }, []);

  // ---------------------------------------------------------------- toasts
  const dismissToast = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);

  /** kind: 'info' | 'wishlist' | 'error'. `link` = optional { to, label }. */
  const notify = useCallback(
    (message, link, kind = 'info') => {
      const id = newId();
      setToasts((prev) => [...prev.slice(-2), { id, message, link, kind }]);
      setTimeout(() => dismissToast(id), kind === 'error' ? 6000 : 3000);
    },
    [dismissToast],
  );

  /** Promo codes that didn't carry over to the account's bag after sign-in. */
  const notifyLostCoupons = useCallback(
    (codes) => {
      if (!codes.length) return;
      notify(
        `Promo code ${codes.join(', ')} couldn’t be applied to your account’s bag. Please re-enter it in your bag.`,
        { to: '/cart', label: 'View bag' },
        'error',
      );
    },
    [notify],
  );

  // ---------------------------------------------------------------- fly-to-icon
  const triggerBump = useCallback((target) => {
    const set = target === 'wishlist' ? setWishlistBump : setCartBump;
    set(true);
    setTimeout(() => set(false), 600);
  }, []);

  const removeFlyEvent = useCallback((id) => setFlyEvents((prev) => prev.filter((e) => e.id !== id)), []);

  const triggerFlyAnimation = useCallback(
    (type, sourceEl, imageSrc = null) => {
      const targetEl = (type === 'wishlist' ? headerWishlistRef : headerCartRef).current;
      if (!sourceEl || !targetEl || !sourceEl.isConnected) {
        triggerBump(type);
        return;
      }
      const src = sourceEl.getBoundingClientRect();
      const dst = targetEl.getBoundingClientRect();
      setFlyEvents((prev) => [
        ...prev,
        {
          id: newId(),
          type,
          imageSrc,
          startX: src.left + src.width / 2,
          startY: src.top + src.height / 2,
          endX: dst.left + dst.width / 2,
          endY: dst.top + dst.height / 2,
        },
      ]);
    },
    [triggerBump],
  );

  // ---------------------------------------------------------------- start-up
  useEffect(() => {
    if (cartId) {
      bc.getCart(cartId)
        .then((c) => {
          setCart(c);
          if (!c) setCartId(null); // cart expired or was checked out
        })
        .catch(() => {})
        .finally(() => setCartLoading(false));
    }
    bc.getCustomer()
      .then(setCustomer)
      .catch(() => setCustomer(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Signed in: load the account wishlist and move this browser's guest items into it.
  useEffect(() => {
    if (!customer) {
      setAccountWishlist(null);
      return undefined;
    }
    let cancelled = false;
    setWishlistLoading(true);
    (async () => {
      try {
        let list = await bc.getCustomerWishlist();
        const guestIds = local.wishlist.filter((id) => !list?.items.some((i) => i.productId === id));
        if (guestIds.length) {
          list = list ? await bc.addWishlistItems(list.id, guestIds) : await bc.createWishlist(guestIds);
          setLocal((l) => ({ ...l, wishlist: [] }));
        }
        if (!cancelled) setAccountWishlist(list ?? { id: null, items: [] });
      } catch (e) {
        if (!cancelled) {
          setAccountWishlist({ id: null, items: [], error: true });
          notify('We couldn’t load your saved wishlist from your account.', undefined, 'error');
        }
      } finally {
        if (!cancelled) setWishlistLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customer?.entityId]);

  const wishlistIds = useMemo(
    () => (customer && accountWishlist ? accountWishlist.items.map((i) => i.productId) : local.wishlist),
    [customer, accountWishlist, local.wishlist],
  );

  /**
   * Adds/removes a product. Returns true when it was added, false when removed, null when ignored
   * (a save for this product is still in progress) or failed.
   */
  const toggleWishlist = useCallback(
    async (product, sourceEl = null) => {
      const id = product.id;
      if (wishlistPending.includes(id)) return null;
      const adding = !wishlistIds.includes(id);

      // Guests: this browser only.
      if (!customer) {
        setLocal((l) => ({
          ...l,
          wishlist: adding ? [id, ...l.wishlist.filter((x) => x !== id)] : l.wishlist.filter((x) => x !== id),
        }));
        if (adding) triggerFlyAnimation('wishlist', sourceEl);
        notify(
          adding ? `${product.name} saved to your Wishlist` : `${product.name} removed from your Wishlist`,
          adding ? { to: '/wishlist', label: 'View' } : undefined,
          'wishlist',
        );
        return adding;
      }

      // Signed in, account wishlist still loading: wait, otherwise a second wishlist could be created.
      if (wishlistLoading || !accountWishlist) {
        notify('Your wishlist is still loading — please try again in a moment.');
        return null;
      }

      // Signed in: BigCommerce account wishlist (optimistic, rolled back on failure).
      const before = accountWishlist;
      setWishlistPending((p) => [...p, id]);
      setAccountWishlist((w) => ({
        ...(w ?? { id: null }),
        items: adding
          ? [...(w?.items ?? []), { itemId: null, productId: id }]
          : (w?.items ?? []).filter((i) => i.productId !== id),
      }));
      if (adding) triggerFlyAnimation('wishlist', sourceEl);
      try {
        let updated;
        if (adding) {
          updated = before?.id ? await bc.addWishlistItems(before.id, [id]) : await bc.createWishlist([id]);
        } else {
          const itemIds = (before?.items ?? []).filter((i) => i.productId === id && i.itemId).map((i) => i.itemId);
          updated = itemIds.length ? await bc.deleteWishlistItems(before.id, itemIds) : before;
        }
        setAccountWishlist(updated ?? { id: before?.id ?? null, items: [] });
        notify(
          adding ? `${product.name} saved to your Wishlist` : `${product.name} removed from your Wishlist`,
          adding ? { to: '/wishlist', label: 'View' } : undefined,
          'wishlist',
        );
        return adding;
      } catch (e) {
        setAccountWishlist(before);
        notify(e.message || 'We couldn’t update your wishlist. Please try again.', undefined, 'error');
        return null;
      } finally {
        setWishlistPending((p) => p.filter((x) => x !== id));
      }
    },
    [customer, accountWishlist, wishlistIds, wishlistPending, wishlistLoading, notify, triggerFlyAnimation],
  );

  // ---------------------------------------------------------------- cart
  /** Runs a cart change, keeps the UI in sync, and reports errors. */
  const runCart = useCallback(
    async (fn, successMessage) => {
      setCartBusy(true);
      try {
        const updated = await fn();
        setCart(updated);
        setCartId(updated?.entityId ?? null);
        if (successMessage) notify(successMessage, { to: '/cart', label: 'View bag' });
        return true;
      } catch (e) {
        notify(e.message || 'Something went wrong with the cart.', undefined, 'error');
        return false;
      } finally {
        setCartBusy(false);
      }
    },
    [notify, setCartId],
  );

  const value = useMemo(() => {
    const cartSummary = summarize(cart);

    return {
      deliveryLocation: local.location,
      /** Short city name, e.g. "Toronto". */
      city: local.location.city.split(' (')[0],
      setDeliveryLocation: (location) => setLocal((l) => ({ ...l, location })),

      cart,
      cartId,
      cartSummary,
      cartLoading,
      cartBusy,
      customer,

      // toasts (the list itself is in StoreEffectsContext, see useStoreEffects)
      notify,
      dismissToast,

      // fly-to-icon + header bumps
      headerWishlistRef,
      headerCartRef,
      wishlistBump,
      cartBump,
      triggerBump,
      removeFlyEvent,

      // quick view
      quickViewProduct,
      setQuickViewProduct,

      // ---- wishlist
      wishlist: wishlistIds,
      /** 'account' = saved on the BigCommerce customer account; 'browser' = this browser only. */
      wishlistSource: customer ? 'account' : 'browser',
      wishlistLoading,
      isWishlistPending: (productId) => wishlistPending.includes(productId),
      isInWishlist: (productId) => wishlistIds.includes(productId),
      toggleWishlist,

      // ---- cart (BigCommerce)
      /** Adds to the BigCommerce cart; on success flies the product photo to the bag icon. */
      addToCart: async ({ productId, quantity = 1, selectedOptions, name, image, sourceEl }) => {
        const ok = await runCart(async () => {
          const lineItems = [{ productEntityId: productId, quantity, selectedOptions }];
          if (cartId) {
            try {
              return await bc.addCartLineItems(cartId, lineItems);
            } catch (e) {
              // Saved cart no longer exists (expired / already checked out) → start a new one.
              // Don't rely only on the error wording: ask BigCommerce whether the cart still exists
              // (getCart returns null for a missing cart; a network failure keeps the original error).
              const gone =
                /not found|does not exist|invalid cart/i.test(e.message) ||
                (await bc.getCart(cartId).catch(() => undefined)) === null;
              if (!gone) throw e;
            }
          }
          return bc.createCart(lineItems);
        }, `${name ?? 'Item'} added to your shopping bag`);
        if (ok) triggerFlyAnimation('cart', sourceEl, image);
        return ok;
      },

      updateQty: (line, qty) =>
        runCart(() =>
          bc.updateCartLineItem(cartId, line.lineId, {
            quantity: qty,
            productEntityId: line.productId,
            variantEntityId: line.variantId,
            selectedOptions: bc.selectedOptionsToInput(line.selectedOptions),
          }),
        ),

      removeLine: (line) => runCart(() => bc.deleteCartLineItem(cartId, line.lineId)),

      /** Reloads the cart from BigCommerce (e.g. after a promo code changed its amounts). */
      refreshCart: async () => {
        if (!cartId) return;
        try {
          const c = await bc.getCart(cartId);
          if (c) setCart(c);
        } catch {
          // keep showing the current cart; the next change reloads it
        }
      },

      /** After the server confirms the paid order (see CheckoutPage): the cart became an order, so forget it. */
      clearCompletedCart: () => {
        setCart(null);
        setCartId(null);
      },

      // ---- customer account (BigCommerce)
      login: async (email, password) => {
        const codes = await appliedCouponCodes(cartId);
        const result = await bc.login(email, password, cartId);
        setCustomer(result.customer);
        if (result.cartId) {
          if (result.cartId !== cartId) notifyLostCoupons(await carryOverCoupons(codes, result.cartId));
          setCartId(result.cartId);
          setCart(await bc.getCart(result.cartId));
        }
        return result.customer;
      },
      register: async (details) => {
        await bc.registerCustomer(details);
        const codes = await appliedCouponCodes(cartId);
        const result = await bc.login(details.email, details.password, cartId);
        setCustomer(result.customer);
        // Same as login: BigCommerce merges the guest bag into the new account's cart.
        if (result.cartId) {
          if (result.cartId !== cartId) notifyLostCoupons(await carryOverCoupons(codes, result.cartId));
          setCartId(result.cartId);
          setCart(await bc.getCart(result.cartId));
        }
        return result.customer;
      },
      logout: async () => {
        await bc.logout().catch(() => {});
        // Forget the saved checkout contact details on this browser (see useCheckoutDetails).
        try {
          localStorage.removeItem('ltf-checkout-details');
        } catch {
          // storage blocked
        }
        setCustomer(null);
        setCart(null);
        setCartId(null);
      },
    };
  }, [
    local,
    cart,
    cartId,
    cartLoading,
    cartBusy,
    customer,
    notify,
    notifyLostCoupons,
    dismissToast,
    wishlistBump,
    cartBump,
    triggerBump,
    removeFlyEvent,
    quickViewProduct,
    wishlistIds,
    wishlistLoading,
    wishlistPending,
    toggleWishlist,
    runCart,
    setCartId,
    triggerFlyAnimation,
  ]);

  // Short-lived UI effects (toasts, fly-to-icon particles) change often; keeping them in their own
  // context means a toast doesn't re-render every component that uses the store.
  const effects = useMemo(
    () => ({ toasts, dismissToast, flyEvents, removeFlyEvent, triggerBump }),
    [toasts, dismissToast, flyEvents, removeFlyEvent, triggerBump],
  );

  return (
    <StoreContext.Provider value={value}>
      <StoreEffectsContext.Provider value={effects}>{children}</StoreEffectsContext.Provider>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

/** Toast list and fly-to-icon events (used by ToastContainer and FlyToIconOverlay). */
export function useStoreEffects() {
  const ctx = useContext(StoreEffectsContext);
  if (!ctx) throw new Error('useStoreEffects must be used inside <StoreProvider>');
  return ctx;
}
