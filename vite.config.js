import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleCheckout } from './server/checkout.js';
import { readFile } from 'node:fs/promises';
import { handleSeoPage } from './server/seoPage.js';
import { handleSitemap } from './server/sitemap.js';
import { homeMeta, injectIntoTemplate } from './src/seo/core.js';

/** Runs a standard Request → Response handler as Connect middleware (dev / preview server). */
const asMiddleware = (handler) => async (req, res, next) => {
  try {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
    const response = await handler(new Request(`http://${req.headers.host || 'localhost'}${req.originalUrl || req.url}`, { method: req.method, headers }));
    if (!response) return next();
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    next(e);
  }
};

/**
 * Same as production (vercel.json): /sitemap.xml in `vite` and `vite preview`, and in `vite preview`
 * page URLs are served by server/seoPage.js with the built dist/index.html, so per-page tags,
 * status codes and redirects can be checked locally. (`vite` keeps its normal page handling.)
 */
function seoServer(env) {
  const sitemap = asMiddleware((request) => handleSitemap(request, env));
  const isPageRequest = (req) => {
    const path = (req.url || '/').split('?')[0];
    return (
      (req.method === 'GET' || req.method === 'HEAD') &&
      path !== '/' &&
      path !== '/index.html' &&
      !path.startsWith('/api/') &&
      !path.startsWith('/assets/') &&
      !/\.[a-z0-9]{1,8}$/i.test(path) &&
      (req.headers.accept || '').includes('text/html')
    );
  };
  const pages = asMiddleware((request) =>
    handleSeoPage(request, env, { loadTemplate: () => readFile('dist/index.html', 'utf8') }),
  );
  return {
    name: 'ltf-seo-server',
    configureServer(server) {
      server.middlewares.use('/sitemap.xml', sitemap);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/sitemap.xml', sitemap);
      server.middlewares.use((req, res, next) => (isPageRequest(req) ? pages(req, res, next) : next()));
    },
  };
}

/**
 * Writes the home page's search / social metadata and JSON-LD (src/seo/core.js) between the
 * seo:* markers in index.html. Other URLs get their own tags from server/seoPage.js in production.
 * Adds tags to <head> and a <noscript> block only; nothing visible changes.
 */
function seoHomeHead() {
  return {
    name: 'ltf-seo-home-head',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const out = injectIntoTemplate(html, homeMeta());
        if (!out) throw new Error('[seo] index.html is missing the <!-- seo:head:start/end --> markers.');
        return out;
      },
    },
  };
}

/**
 * Serves /api/checkout in `vite` and `vite preview` with the same handler Vercel runs (api/checkout.js).
 * The handler gets the server-only variables from .env.local; none of them reach the browser bundle.
 */
function checkoutApi(env) {
  const mount = (server) => {
    server.middlewares.use('/api/checkout', async (req, res) => {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        const request = new Request('http://localhost/api/checkout', {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
        });
        const response = await handleCheckout(request, env);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(await response.text());
      } catch (e) {
        console.error('[checkout] dev middleware error:', e?.message);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end('{"error":{"code":"UNEXPECTED","message":"Something went wrong. Please try again."}}');
      }
    });
  };
  return { name: 'ltf-checkout-api', configureServer: mount, configurePreviewServer: mount };
}

// The BigCommerce storefront token is a server-side secret. It is read here from .env.local
// (no VITE_ prefix, so it is never bundled into the browser code) and attached by the dev /
// preview server proxy: the browser calls /api/graphql, the proxy forwards it to BigCommerce.
// In production, the hosting platform needs an equivalent proxy (see README).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['BIGCOMMERCE_', 'MONERIS_']);
  const storeHash = env.BIGCOMMERCE_STORE_HASH;
  const channelId = env.BIGCOMMERCE_CHANNEL_ID || '1';
  const token = env.BIGCOMMERCE_STOREFRONT_TOKEN;

  if (!storeHash || !token) {
    console.warn(
      '\n[bigcommerce] BIGCOMMERCE_STORE_HASH or BIGCOMMERCE_STOREFRONT_TOKEN is missing in .env.local — store data will not load.\n',
    );
  }

  const proxy = {
    '/api/graphql': {
      target: `https://store-${storeHash}-${channelId}.mybigcommerce.com`,
      changeOrigin: true,
      rewrite: () => '/graphql',
      headers: { Authorization: `Bearer ${token}` },
      configure: (p) => {
        // Make it a plain server-to-server request: the storefront token has no allowed CORS
        // origins, so BigCommerce rejects requests that carry a browser Origin (403).
        // Cookies aren't needed either — the cart is tracked by its id.
        const keep = new Set(['host', 'content-type', 'content-length', 'accept', 'authorization', 'x-bc-customer-access-token']);
        p.on('proxyReq', (req) => {
          req.getHeaderNames().forEach((name) => {
            if (!keep.has(name.toLowerCase())) req.removeHeader(name);
          });
          req.setHeader('User-Agent', 'letstalk-flowers-storefront-proxy');
        });
      },
    },
  };

  return {
    plugins: [react(), checkoutApi(env), seoHomeHead(), seoServer(env)],
    server: { proxy },
    preview: { proxy },
  };
});
