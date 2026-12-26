import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { DEMO } from '../data';
import { reduced } from '../lib/hooks';

/*
 * Rutas de dos niveles: seccion + detalle.
 *   /                      inicio
 *   /catalogo/hogar        categoría
 *   /producto/lampara      ficha
 *   /admin/pedidos         panel
 * En la vista previa la misma ruta va en el hash (#producto-lampara).
 */
export interface Route { page: '' | 'catalogo' | 'producto' | 'admin'; id: string }
const PAGES = ['catalogo', 'producto', 'admin'];

function leer(ruta: string): Route {
  const raw = DEMO ? ruta.replace(/^[^#]*#?/, '') : ruta.replace(/^\/|\/$/g, '');
  const i = raw.indexOf(DEMO ? '-' : '/');
  const page = i < 0 ? raw : raw.slice(0, i);
  return PAGES.includes(page) ? { page: page as Route['page'], id: i < 0 ? '' : decodeURIComponent(raw.slice(i + 1)) } : { page: '', id: '' };
}
const read = () => leer(DEMO ? location.hash : location.pathname);
export const href = (page: Route['page'] = '', id = '') =>
  DEMO ? '#' + (page ? page + (id ? '-' + encodeURIComponent(id) : '') : 'inicio') : '/' + page + (id ? '/' + encodeURIComponent(id) : '');

let route = read();
const subs = new Set<() => void>();
const positions = new Map<string, number>();
const here = () => route.page + '/' + route.id;
let pending = '';

function apply(restore: boolean) {
  const from = here();
  const next = read();
  if (next.page === route.page && next.id === route.id) return;
  if (!restore) positions.set(from, scrollY);
  const change = () => {
    flushSync(() => { route = next; subs.forEach((f) => f()); });
    const stay = route.page === 'admin' || (route.page === 'catalogo' && from.startsWith('catalogo/'));
    if (!stay) scrollTo(0, restore ? positions.get(here()) || 0 : 0);
  };
  if (next.page === 'admin' || route.page === 'admin') return change();
  // entre la portada negra y el catálogo dorado, la línea se abre o se cierra; dentro del catálogo, los productos se acomodan
  // o la foto tocada viaja hasta la ficha
  const negro = !route.page ? document.documentElement.dataset.ground === 'black' : !next.page && (restore ? positions.get('/') || 0 : 0) < innerHeight * 0.4;
  transicion(change, !route.page ? (negro ? 'abre' : '') : !next.page ? (negro ? 'cierra' : '') : next.page === 'producto' ? 'foto' : next.page === route.page ? 'orden' : '');
}
function transicion(change: () => void, tipo: string) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void>; ready: Promise<void> } }, raiz = document.documentElement;
  if (!doc.startViewTransition || reduced() || document.visibilityState !== 'visible') return change();
  raiz.dataset.vt = tipo;
  const t = doc.startViewTransition(change); t.ready.catch(() => null); // si se navega de nuevo antes de que termine, el navegador la corta y avisa
  t.finished.catch(() => null).then(() => { if (raiz.dataset.vt === tipo) delete raiz.dataset.vt; });
}
/** Cambios de orden o de vista dentro de una misma página: cada producto se mueve a su lugar nuevo. */
export const reordenar = (f: () => void) => transicion(() => flushSync(f), 'orden');
history.scrollRestoration = 'manual';
addEventListener('popstate', () => { const h = location.href; apply(h !== pending); pending = ''; });

export function go(to: string) {
  // el enlace de la página en la que ya se está lleva arriba de todo; de muy abajo, sin pasar por todo lo del medio
  const r = leer(to);
  if (r.page === route.page && r.id === route.id) { if (r.page !== 'admin') scrollTo({ top: 0, behavior: reduced() || scrollY > innerHeight * 2.5 ? 'auto' : 'smooth' }); return; }
  if (DEMO) { pending = new URL(to, location.href).href; if (location.href !== pending) { location.hash = to; } return; }
  history.pushState(null, '', to);
  apply(false);
}
/** Los enlaces internos se resuelven acá; los demás siguen su camino normal. */
addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  const h = a.getAttribute('href')!;
  if (h.startsWith(DEMO ? '#' : '/') && !h.startsWith('//')) { e.preventDefault(); go(h); }
});
export const useRoute = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => route);
