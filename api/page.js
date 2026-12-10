// Vercel serverless function behind every page URL (vercel.json rewrites them here; static files
// such as /assets/*, /robots.txt and the home page's index.html are served directly).
// Returns the app's index.html with that URL's own search metadata and HTTP status — see server/seoPage.js.
// Uses the same BIGCOMMERCE_* Environment Variables as api/graphql.js.
import { handleSeoPage } from '../server/seoPage.js';

export function GET(request) {
  return handleSeoPage(request, process.env);
}

export function HEAD(request) {
  return handleSeoPage(request, process.env);
}
