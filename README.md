# Kelto Engineering & Design LLC: website

Astro 7 + Tailwind CSS v4. Docs are in `../docs`.

```
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run preview
```

Edit contact details in `src/data/site.ts` and services in `src/data/services.ts`.
Deploy `dist/` to Cloudflare Pages or Netlify (build: `npm run build`, output: `dist`).

## Contact and careers forms

Both forms validate every field in the browser (required fields, email, phone, link, length limits, spam honeypot) and POST to `/api/contact`. That is a Cloudflare Pages Function (`functions/api/contact.ts`) which validates again on the server and sends the email with [Resend](https://resend.com). The Resend key never reaches the browser.

**One-time setup**
1. Resend: add and verify the domain `keltoengineering.com` (DNS records), then create an API key.
2. Cloudflare Pages project -> Settings -> Environment variables (Production, and Preview if wanted):
   - `RESEND_API_KEY`: your Resend key (mark as secret)
   - `MAIL_FROM`: `Kelto Website <noreply@keltoengineering.com>` (must be on the verified domain)
   - `MAIL_TO`: `sales@keltoengineering.com` (comma separate for several)
   - `MAIL_TO_CAREERS`: optional, a separate inbox for applications
   - `TURNSTILE_SECRET`: Cloudflare Turnstile secret key (bot check, recommended; create a widget at Cloudflare dashboard -> Turnstile)
   - Build variable `PUBLIC_TURNSTILE_SITE_KEY`: the Turnstile site key (public). Without it the widget is not shown
   - Optional: bind a KV namespace named `RATE_LIMIT` (Settings -> Bindings) so rate limits hold across all servers
   - Spam defence: same-site origin only, honeypot, too-fast check, per-IP limit (5 per 15 min, 15 per day), per-email limit, Turnstile, spam-content and duplicate filters, 60 s cooldown per browser
3. Deploy. The `functions/` folder is picked up automatically.

**Local testing:** `npm run build`, copy `.dev.vars.example` to `.dev.vars`, then `npx wrangler pages dev dist`. Plain `npm run dev` has no function, so the forms fall back to opening the email app (mailto).

Resumes are shared as links (Drive, Dropbox, LinkedIn) because the form sends text only. Replies go to the visitor (`reply_to`).
