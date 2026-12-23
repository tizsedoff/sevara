import type { Order, Settings } from '../types';

let currency: Settings['currency'] = 'USD';
export const setCurrency = (c: Settings['currency']) => { currency = c; };
const nf = (d: number) => new Intl.NumberFormat('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const int = (n: number) => nf(0).format(n);
export const money = (n: number) => (currency === 'USD' ? 'US$ ' : '$ ') + nf(n % 1 ? 2 : 0).format(n);
export const short = (n: number) => (n >= 1e6 ? nf(1).format(n / 1e6) + ' M' : n >= 1e4 ? nf(1).format(n / 1e3) + ' mil' : int(n));
export const pct = (n: number, d = 1) => nf(d).format(n * 100) + ' %';
export const off = (p: { price: number; oldPrice: number }) => (p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);

const dt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('es-AR', o);
export const date = (t: number) => dt({ day: 'numeric', month: 'short' }).format(t);
export const dateTime = (t: number) => dt({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(t);
export const dayLabel = (k: string) => { const [y, m, d] = k.split('-').map(Number); return dt({ day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d)); };
export const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'recién' : m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : m < 2880 ? 'ayer' : date(t);
};

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** ¿El fondo pide texto claro? */
export const isDark = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.2;
};
/** Mezcla dos colores; con blanco o negro sirve para los difuminados. */
export const mix = (a: string, b: string, k: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

export const wa = (phone: string, text: string) => {
  let n = phone.replace(/\D/g, '');
  if (n.length === 10) n = '549' + n; // celular argentino sin prefijo
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};
export const orderText = (o: Pick<Order, 'number' | 'items' | 'total' | 'name' | 'city' | 'note'>) => [
  `Hola, soy ${o.name}. Hice el pedido N.º ${o.number}:`, '',
  ...o.items.map((i) => `${i.qty} × ${i.name}${i.color ? ` (${i.color})` : ''}: ${money(i.price * i.qty)}`), '',
  `Total: ${money(o.total)}`,
  ...(o.city ? [`Entrega en ${o.city}`] : []), ...(o.note ? [o.note] : []),
].join('\n');

/** Une lo que va con guion (USB-C) para que no se corte en dos renglones. */
export const junto = (s: string) => s.replace(/(\w)-(?=\w)/g, '$1\u2060-\u2060');
