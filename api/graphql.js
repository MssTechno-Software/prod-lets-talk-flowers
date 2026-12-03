// Vercel serverless function served at /api/graphql (production counterpart of the Vite dev proxy).
// Set BIGCOMMERCE_STORE_HASH, BIGCOMMERCE_CHANNEL_ID and BIGCOMMERCE_STOREFRONT_TOKEN in the
// Vercel project's Environment Variables — never in a VITE_ variable or in the repository.
import { handleGraphqlProxy } from '../server/graphqlProxy.js';

export function POST(request) {
  return handleGraphqlProxy(request, process.env);
}
