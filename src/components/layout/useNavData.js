import { useEffect, useState } from 'react';
import { getCategoryProducts } from '../../api/catalog.js';
import { getHomeProducts } from '../../api/bigcommerce.js';

/**
 * Format live BigCommerce price.
 * Examples: $75 or $99.95
 */
export const shortPrice = (value) => {
  const amount = Number(value ?? 0);

  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
};

/**
 * Get a unique key for each live product source.
 */
const getLiveKey = (live) => {
  return live?.source === 'newest' ? 'newest' : live?.category;
};

/**
 * Loads live products needed by the navigation dropdown.
 *
 * Supported sources:
 * 1. BigCommerce category products
 * 2. Newest BigCommerce products
 *
 * Returns:
 * {
 *   newest: {
 *     status: 'ready',
 *     products: [...]
 *   }
 * }
 */
export function useNavCategoryProducts(item, enabled) {
  const requests = [
    ...(item?.columns ?? [])
      .filter((column) => column.live)
      .map((column) => ({
        key: getLiveKey(column.live),
        source: column.live.source ?? 'category',
      })),

    ...(item?.featuredCard?.liveImage
      ? [
          {
            key: item.featuredCard.liveImage,
            source:
              item.featuredCard.liveImage === 'newest'
                ? 'newest'
                : 'category',
          },
        ]
      : []),
  ].filter(
    (request, index, all) =>
      request.key &&
      all.findIndex(
        (candidate) =>
          candidate.key === request.key &&
          candidate.source === request.source,
      ) === index,
  );

  const requestKey = JSON.stringify(requests);

  const [state, setState] = useState({});

  useEffect(() => {
    if (!enabled || !requestKey || requestKey === '[]') {
      return undefined;
    }

    let cancelled = false;

    const activeRequests = JSON.parse(requestKey);

    activeRequests.forEach(({ key, source }) => {
      setState((current) => ({
        ...current,
        [key]: {
          status: 'loading',
          products: [],
        },
      }));

      // Christmas uses newest products directly.
      // Other menus continue using their category data.
      const request =
        source === 'newest'
          ? getHomeProducts(8).then((home) => ({
              available: (home.newest ?? []).length > 0,
              products: home.newest ?? [],
            }))
          : getCategoryProducts(key);

      request
        .then((result) => {
          if (cancelled) return;

          setState((current) => ({
            ...current,
            [key]: {
              status:
                result.available === false ||
                !result.products?.length
                  ? 'unavailable'
                  : 'ready',

              products: result.products ?? [],
            },
          }));
        })
        .catch(() => {
          if (!cancelled) {
            setState((current) => ({
              ...current,
              [key]: {
                status: 'error',
                products: [],
              },
            }));
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [requestKey, enabled]);

  return state;
}

/**
 * Builds dropdown links from live products.
 *
 * Each product displays:
 * Product Name ($Price)
 */
export function columnLinks(col, live) {
  const key = getLiveKey(col.live);

  const entry = col.live ? live[key] : null;

  const offset = col.live?.offset ?? 0;
  const limit = col.live?.limit ?? 0;

  const products =
    entry?.products?.slice(offset, offset + limit) ?? [];

  return {
    links: [
      ...(col.links ?? []),

      ...products.map((product) => ({
        label: `${product.name} (${shortPrice(product.price)})`,
        to: `/product/${product.slug}`,
      })),

      ...(col.linksAfter ?? []),
    ],

    liveStatus: col.live
      ? entry?.status ?? 'loading'
      : null,

    liveEmpty: col.live
      ? entry?.status === 'ready' && products.length === 0
      : false,
  };
}