import type { Product, Site } from '../types';

/** El orden de la tienda: categorías como en el panel, después por tipo y al final lo más nuevo. */
export function ordered({ products, categories }: Site): Product[] {
  const c = Object.fromEntries(categories.map((x, i) => [x.id, { i, subs: x.subs }]));
  return [...products].sort((a, b) => (c[a.category]?.i ?? 99) - (c[b.category]?.i ?? 99)
    || (c[a.category]?.subs.indexOf(a.sub) ?? 0) - (c[b.category]?.subs.indexOf(b.sub) ?? 0) || b.createdAt - a.createdAt);
}
const MAX = 24;
/** En la línea entran todos hasta 24. Con más, quedan los destacados. */
export function onLine(site: Site): Product[] {
  const all = ordered(site).filter((p) => p.model || p.images[0]);
  if (all.length <= MAX) return all;
  const top = all.filter((p) => p.featured);
  return (top.length > 3 ? top : all).slice(0, MAX);
}
