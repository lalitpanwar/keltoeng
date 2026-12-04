# Design System

Derived from the Kelto logo: a bold navy "K" with a blue leg and three cyan fiber strands ending in nodes. The visual theme is **connectivity**: lines, nodes and signal paths.

## Color
| Token | Hex | Use |
|-------|-----|-----|
| navy-950 | #04142F | Dark sections, footer |
| navy-900 | #062A5C | Headings, primary buttons (logo navy) |
| navy-800 | #0A3A78 | Hover, gradients |
| blue-500 | #1F86CB | Links, accents (logo blue) |
| cyan-400 | #1CB8EE | Highlights, nodes, glow (logo cyan) |
| ink-700 | #33445C | Body text |
| ink-500 | #5B6B82 | Secondary text (4.9:1 on white) |
| line | #E3E9F2 | Borders |
| mist | #F4F7FB | Alternate section background |

Gradient accent: `navy-900 → blue-500 → cyan-400`, used sparingly (hero, key numbers, one divider).

## Typography
- Headings: **Red Hat Display**, light (300) with bold (800) keywords, uppercase in the hero. Clean and corporate.
- Accent words: **EB Garamond** italic in blue (e.g. 'control room'), for an editorial, premium touch.
- Body/UI: **Source Sans 3** 400/600.
- Scale (desktop / mobile): H1 64/40, H2 44/30, H3 24/20, body 18/16, small 14.
- Eyebrow labels: 13 px, uppercase, 0.14em tracking, cyan-blue.

## Layout
- Container max 1200 px, 24 px side padding (20 on mobile).
- 12-col grid, 8-pt spacing; section padding 112 px desktop / 72 px mobile.
- Radius: 14 px cards, 999 px pills. Shadows: soft, navy-tinted.

## Components
Header (sticky, blur on scroll, services dropdown), Button (primary / secondary / ghost), Eyebrow, SectionHeading, ServiceCard (icon, title, summary, arrow), Stat, ProcessStep, CTA band (dark with network graphic), ContactCard, Footer (dark, white logo).

## Signature visuals
- **Hero network graphic:** SVG fiber curves and nodes echoing the logo, with slow signal pulses (CSS only).
- **Dot-grid + radial glow** backgrounds on dark sections.
- **Photography:** cinematic full-bleed hero (cell tower at dusk) with slow Ken Burns zoom, plus one photo per service. Free-license Unsplash images in public/images/, navy-tinted overlays for consistency. Replace with the client's own photos when available.
- **Glassmorphism** cards over photos, animated network lines, marquee of technologies, interactive 'What we do' showcase (auto-advancing tabs).

## Hero and scroll
Pinned full-screen hero with 4 crossfading slides (brand + 3 services). The page content slides over it like a curtain while the hero text fades and the photo drifts. Native browser scrolling (no smooth-scroll library), scroll progress bar, back-to-top. The hero slider also works with swipe (touch) and click-and-drag (mouse). On phones the heavy effects (backdrop blur, hero parallax, clip-path reveals) are simplified for performance.

## Motion
Scroll-reveal fade-up (500 ms, 60 ms stagger), card lift on hover, pulsing nodes. All disabled under `prefers-reduced-motion`.

## Accessibility
Contrast ≥ 4.5:1 for text, visible focus ring (cyan, 3 px), 44 px touch targets, skip link, semantic landmarks.


