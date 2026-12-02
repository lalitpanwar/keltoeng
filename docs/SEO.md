# SEO Plan

## Titles and descriptions
Each page has its own keyword-focused title (about 60 characters or fewer, via the `fullTitle` prop in `Base.astro`) and a unique description of 140–160 characters. 404 is `noindex`.

## Target themes
telecom field services USA · cell site installation and commissioning · outside plant engineering and permitting · NOC services 24/7 network monitoring · telecom professional services and staffing.
One primary theme per service page (in H1, title, first paragraph).

## Technical
- Canonical URL on every page (`https://keltoengineering.com`)
- `sitemap-index.xml` via `@astrojs/sitemap`, `robots.txt`
- Open Graph and Twitter card tags, 1200×630 OG image
- JSON-LD `@graph` on every page: `Organization`/`ProfessionalService` (with the 4 services as an offer catalog), `WebSite`, and the page itself (`WebPage`, `AboutPage`, `ContactPage` or `CollectionPage`)
- `BreadcrumbList` on inner pages; a `Service` schema on each service page (capabilities as offers)
- Phone and address are only emitted once real values replace the placeholders in `src/data/site.ts`; `sameAs` is added when the LinkedIn URL is set
- Canonical URLs, sitemap URLs and schema URLs all use the same trailing-slash form; robots, hreflang, OG and Twitter tags in `Base.astro`
- One H1 per page, logical heading order, descriptive link text, alt text on informative images
- Static HTML, no render-blocking scripts, self-hosted fonts

## After launch
Google Search Console and Bing Webmaster verification, submit sitemap, Google Business Profile once an office address is confirmed.

