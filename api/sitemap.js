// Vercel serverless function served at /sitemap.xml (vercel.json rewrite) — see server/sitemap.js.
// Uses the same BIGCOMMERCE_* Environment Variables as api/graphql.js.
import { handleSitemap } from '../server/sitemap.js';

export function GET(request) {
  return handleSitemap(request, process.env);
}

export function HEAD(request) {
  return handleSitemap(request, process.env);
}
