# Tech Stack

**Decision: Astro (final).** Static, near-zero JS, best fit for a fast, SEO-friendly corporate site.

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | Astro 7 | Static output, islands only where needed |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) with design tokens in `global.css` | Fast, consistent UI |
| Language | TypeScript | Typed data files |
| Icons | `astro-icon` + Lucide set | Inline SVG, no runtime JS |
| Fonts | Self-hosted via Fontsource (Red Hat Display, Source Sans 3, EB Garamond) | No Google request, better privacy and speed |
| SEO | `@astrojs/sitemap`, meta + JSON-LD built into `layouts/Base.astro` | Built-in best practice |
| Interactions | Vanilla JS (hero slider with swipe/drag, scroll reveals, pinned horizontal scroll). Native browser scrolling, no scroll library | No React needed, small JS |
| Forms | Browser validation (`src/lib/forms.ts`) + Cloudflare Pages Function (`functions/api/contact.ts`) sending mail via Resend | Real email delivery; the API key stays on the server, site stays static |
| Hosting | Cloudflare Pages or Netlify | Free static hosting, global CDN |

## Project layout
```
kelto-site/
  public/brand/        logos (png), favicon, og image
  src/
    data/site.ts       company details (ONE place to edit contact info)
    data/services.ts   all service content
    components/        Header, Footer, Hero, ServiceCard, CTA, Reveal...
    layouts/Base.astro
    pages/             index, about, careers, contact, 404, services/index, services/[slug]
    styles/global.css  tokens + base styles
```

## Commands
`npm install` · `npm run dev` · `npm run build` · `npm run preview`
`npm run ship -- "message"` builds, commits and pushes to GitHub (`--dry` to preview).

## Later options (not in v1)
Decap CMS or Sanity if the client wants to edit content; Resend or Formspree for a real contact form; Plausible for privacy-friendly analytics.

