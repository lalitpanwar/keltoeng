// Responsive image helper: every photo exists as `name.webp` (full) and `name-800.webp` (mobile).
const widths: Record<string, number> = { 'hero-network': 1672, fiber: 1600, field: 1400, osp: 1400, noc: 1400, pro: 1400 };
export const small = (p: string) => p.replace('.webp', '-800.webp');
export const srcset = (p: string) => {
  const w = widths[p.split('/').pop()!.replace('.webp', '')] ?? 1400;
  return `${small(p)} 800w, ${p} ${w}w`;
};
