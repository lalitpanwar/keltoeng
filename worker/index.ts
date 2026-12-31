// Cloudflare Worker entry. Static site files are served from ./dist by Cloudflare itself;
// only /api/* reaches this code (see run_worker_first in wrangler.jsonc).
import { onRequestPost, onRequest } from '../functions/api/contact';

interface Env { ASSETS: { fetch: (r: Request) => Promise<Response> }; [k: string]: unknown }

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/contact') {
      const ctx = { request, env: env as never };
      return request.method === 'POST' ? onRequestPost(ctx) : onRequest(ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
