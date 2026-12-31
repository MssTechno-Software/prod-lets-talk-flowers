import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { handleCheckout } from './server/checkout.js';
import { handleGraphqlProxy } from './server/graphqlProxy.js';
import { readFile } from 'node:fs/promises';
import { handleSeoPage } from './server/seoPage.js';
import { handleSitemap } from './server/sitemap.js';
import { renderLlmsFull } from './server/llmsFull.js';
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
 * Also writes the page's text into #root, which the app replaces when it starts (renderFallbackHtml),
 * with the addresses the build gave the occasion photos, and adds /llms-full.txt to the build.
 */
function seoHomeHead() {
  return {
    name: 'ltf-seo-home-head',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        const photoUrl = (file) => {
          const source = `src/assets/images/brand/${file}`;
          if (!bundle) return `/${source}`; // `vite` (dev) serves the source file
          const asset = Object.values(bundle).find((a) => a.originalFileNames?.includes(source));
          if (!asset) throw new Error(`[seo] ${source} is not part of the build (src/data/homeOccasions.js).`);
          return `/${asset.fileName}`;
        };
        const out = injectIntoTemplate(html, homeMeta({ photoUrl }));
        if (!out) throw new Error('[seo] index.html is missing the <!-- seo:head:start/end --> markers.');
        return out;
      },
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'llms-full.txt', source: renderLlmsFull() });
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

/**
 * Serves /api/graphql in `vite` and `vite preview` with the same handler Vercel runs (api/graphql.js →
 * server/graphqlProxy.js): operation allowlist, rate limits, the server-side storefront token and the
 * newsletter → Omnisend sync all behave as in production. The BigCommerce storefront token and the
 * Omnisend API key are read from .env.local (no VITE_ prefix), so they never reach the browser bundle.
 */
function graphqlApi(env) {
  const mount = (server) => {
    server.middlewares.use('/api/graphql', async (req, res) => {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const headers = new Headers();
        for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
        if (!headers.has('x-forwarded-for') && req.socket?.remoteAddress) headers.set('x-forwarded-for', req.socket.remoteAddress);
        const request = new Request('http://localhost/api/graphql', {
          method: req.method,
          headers,
          body: req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks),
        });
        const response = await handleGraphqlProxy(request, env);
        res.statusCode = response.status;
        response.headers.forEach((value, key) => res.setHeader(key, value));
        res.end(await response.text());
      } catch (e) {
        console.error('[graphql] dev middleware error:', e?.message);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end('{"errors":[{"message":"Something went wrong. Please try again."}]}');
      }
    });
  };
  return { name: 'ltf-graphql-api', configureServer: mount, configurePreviewServer: mount };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['BIGCOMMERCE_', 'MONERIS_', 'OMNISEND_']);

  if (!env.BIGCOMMERCE_STORE_HASH || !env.BIGCOMMERCE_STOREFRONT_TOKEN) {
    console.warn(
      '\n[bigcommerce] BIGCOMMERCE_STORE_HASH or BIGCOMMERCE_STOREFRONT_TOKEN is missing in .env.local — store data will not load.\n',
    );
  }
  if (!env.OMNISEND_API_KEY) {
    console.warn('[omnisend] OMNISEND_API_KEY is missing in .env.local — newsletter signups will not be sent to Omnisend.');
  }

  return {
    plugins: [react(), graphqlApi(env), checkoutApi(env), seoHomeHead(), seoServer(env)],
  };
});
