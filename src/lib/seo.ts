import { money } from './format';
import type { Product } from '../types';

let tienda = 'SEVARA';
export const setTienda = (n: string) => { tienda = n || 'SEVARA'; };
const DESC = document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content || '';
/** Título, descripción y datos del producto para buscadores. Devuelve cómo dejar todo como estaba. */
export function seo(titulo: string, desc = '', p?: Product) {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
  document.title = `${titulo} | ${tienda}`; if (meta) meta.content = desc || DESC;
  let j: HTMLScriptElement | null = null;
  if (p) {
    j = document.createElement('script'); j.type = 'application/ld+json';
    j.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku || undefined, description: p.description, image: p.images.map((x) => new URL(x, document.baseURI).href),
      offers: { '@type': 'Offer', price: p.price, priceCurrency: money(1).startsWith('US') ? 'USD' : 'ARS', availability: 'https://schema.org/' + (p.stock ? 'InStock' : 'OutOfStock') } });
    document.head.append(j);
  }
  return () => { document.title = tienda + ' Global Group'; if (meta) meta.content = DESC; j?.remove(); };
}
