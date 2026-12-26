import { useSyncExternalStore } from 'react';
import { api } from '../data';
import { setCurrency } from '../lib/format';
import { setTienda } from '../lib/seo';
import type { Product, Site } from '../types';

export interface Line { id: string; color: string; qty: number }
interface State { site: Site | null; error: string; cart: Line[]; panel: '' | 'cart'; toast: string }

const KEY = 'sevara_pedido';
let cart: Line[] = [];
try { cart = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(cart)) cart = []; } catch { /* sin almacenamiento */ }

let state: State = { site: null, error: '', cart, panel: '', toast: '' };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const useShop = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);

export async function loadSite() {
  try {
    const site = await api.site();
    setCurrency(site.settings.currency); setTienda(site.settings.storeName);
    const vivos = new Map(site.products.map((p) => [p.id, p]));
    set({ site, error: '', cart: state.cart.filter((l) => vivos.has(l.id)) });
  } catch (e) { set({ error: (e as Error).message }); }
}

/** El navegador desde el que se entró al panel no suma visitas: son las tuyas, no las de un cliente. */
const DUENIO = 'sevara_panel';
const esDuenio = () => { try { return localStorage.getItem(DUENIO) === '1'; } catch { return false; } };
export const marcarDuenio = () => { try { localStorage.setItem(DUENIO, '1'); } catch { /* sin almacenamiento */ } };

/** Cada cosa se cuenta una sola vez por visita. */
const visto = new Set<string>();
export function track(type: string, ref = '') {
  const k = type + '|' + ref;
  if (visto.has(k) || esDuenio()) return;
  visto.add(k);
  api.track(type, ref);
}

export const show = (panel: State['panel']) => set({ panel });
let timer = 0;
export const toast = (t: string) => { clearTimeout(timer); set({ toast: t }); timer = window.setTimeout(() => set({ toast: '' }), 2600 + Math.max(0, t.length - 30) * 45); };

function save(next: Line[]) { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* sigue en memoria */ } set({ cart: next }); }
export function add(p: Product, qty = 1, color = p.colors[0]?.name || '', aviso = true) {
  const i = state.cart.findIndex((l) => l.id === p.id && l.color === color);
  const otros = state.cart.reduce((a, l, k) => a + (l.id === p.id && k !== i ? l.qty : 0), 0);
  const actual = i >= 0 ? state.cart[i].qty : 0;
  const n = Math.min(p.stock - otros, actual + qty);
  if (n <= actual) { toast(`No quedan más de ${p.stock} en stock.`); return false; }
  save(i >= 0 ? state.cart.map((l, k) => (k === i ? { ...l, qty: n } : l)) : [...state.cart, { id: p.id, color, qty: n }]);
  track('carrito');
  if (aviso) toast('Sumado a tu pedido');
  return true;
}
export const setQty = (line: Line, qty: number) =>
  save(qty < 1 ? state.cart.filter((l) => l !== line) : state.cart.map((l) => (l === line ? { ...l, qty } : l)));
export const clearCart = () => save([]);
export const count = (c: Line[]) => c.reduce((a, l) => a + l.qty, 0);
