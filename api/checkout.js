// Vercel serverless function served at /api/checkout (the dev / preview server mounts the same handler,
// see vite.config.js). Set BIGCOMMERCE_ACCESS_TOKEN and the MONERIS_* variables in the Vercel project's
// Environment Variables — never in a VITE_ variable or in the repository. See server/checkout.js.
import { handleCheckout } from '../server/checkout.js';

export function POST(request) {
  return handleCheckout(request, process.env);
}
