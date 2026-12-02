# PRD: Kelto Engineering & Design LLC Website

**Domain:** keltoengineering.com  **Tagline:** Engineering the Future of Connectivity.
**Version:** 1.0  **Date:** 2026-12-02  **Status:** Draft for client review

## 1. Purpose
A premium, modern corporate website for a US-based telecom engineering and design firm. The site is mainly a **presentation and credibility asset**. Large carriers, OEMs and enterprise buyers will view it during pitches. It is not a lead-gen funnel, a blog or an application.

## 2. Goals
| # | Goal | Measure |
|---|------|---------|
| G1 | Look established, technical and trustworthy to enterprise and Tier-1 buyers | Client sign-off; no "template" feel |
| G2 | Explain all 4 service lines in under 2 minutes of browsing | Clear homepage service grid + one page per service |
| G3 | Make contact effortless | Contact reachable from every page in 1 click |
| G4 | Be fast and accessible | Lighthouse ≥ 95 (Perf, A11y, SEO, Best Practices) |
| G5 | Present well on a conference-room screen, laptop and phone | Tested at 1920, 1440, 1024, 768, 390 px |

## 3. Audience
1. **Carrier / operator decision makers** (Tier-1 and regional US): want proof of capability and scale.
2. **OEMs, general contractors, tower companies**: want to know scope and partnership fit.
3. **Enterprise buyers** (private wireless, DAS, data center): want end-to-end clarity.

## 4. Scope
**In scope (v1):** Home, About, Services overview, 4 service detail pages, Contact (with contact details), 404.
**Out of scope (v1):** Blog, careers, case studies, client login, CMS, multilingual, e-commerce, live chat.

## 5. Services (final: 4 service lines)
Based on the reference site eesllc.com. Copy is fully rewritten and original.
1. **Field Services:** Radio Base Installation, Commissioning & Integration
2. **Outside Plant Engineering:** Research, Survey, Planning, Designing, Drafting, Permitting
3. **NOC Services:** 24/7 Monitoring & Control
4. **Professional Services:** Resource Management & Staffing
## 6. Functional requirements
| ID | Requirement | Priority |
|----|-------------|----------|
| F1 | Sticky header with logo, nav, services dropdown/mega menu, and "Contact" button | Must |
| F2 | Homepage: hero, trust strip, services grid, capabilities/process, why Kelto, technology coverage, CTA band | Must |
| F3 | Service pages generated from one data file (title, summary, capabilities, deliverables, tech) | Must |
| F4 | Contact page: address, phone, email, hours, response time, form that opens a prefilled email (no backend) | Must |
| F5 | Mobile menu, keyboard accessible, focus visible | Must |
| F6 | Scroll-reveal animations that respect `prefers-reduced-motion` | Should |
| F7 | SEO: unique titles/descriptions, Open Graph, sitemap, robots, JSON-LD (Organization, ProfessionalService) | Must |
| F8 | Single config file for company details so contact info changes in one place | Must |

## 7. Non-functional requirements
- **Performance:** static HTML, zero framework JS on content pages, self-hosted fonts, SVG/CSS visuals, LCP < 1.8 s.
- **Accessibility:** WCAG 2.1 AA (contrast, alt text, landmarks, skip link, reduced motion).
- **Browsers:** last 2 versions of Chrome, Safari, Edge, Firefox; iOS Safari and Android Chrome.
- **Hosting:** static, Cloudflare Pages or Netlify. HTTPS and `www` → apex redirect.

## 8. Content rules
- US English, plain and confident. No hype words, no invented statistics.
- Claims about scale, certifications, client names and years of experience are **not published until the client confirms** them. v1 uses only claims that are factual about the service model.

## 9. Open items needing client input
1. Company phone, email, office address(es), business hours, LinkedIn URL.
2. Confirmation of the 4 service lines.
3. Verified proof points: years in business, projects, carriers served, certifications, OEM experience.
4. Client logos and photos, if any (cleared for use).
5. Preferred form handling later (email service, CRM).

## 10. Milestones
1. Docs and design system (done in this folder)
2. Astro build: layout, home, services, contact
3. Content review and fill-in of the open items
4. QA (responsive, a11y, Lighthouse)
5. Deploy and DNS for keltoengineering.com

