// Reglas de la tienda. Recibe un almacén (Supabase, archivos o memoria) y no sabe nada de HTTP.
import SEMILLA from './semilla.js';
import { calcularMetricas, claveDia, horaDe, VENDIDOS } from './metricas.js';

export class DatoInvalido extends Error {
  constructor(msg, status = 400) { super(msg); this.status = status; }
}
export const ESTADOS = ['nuevo', 'confirmado', 'enviado', 'entregado', 'cancelado'];
const EVENTOS = ['visita', 'interes', 'carrito', 'ficha', 'busqueda', 'sin-resultado'];

const txt = (v, max) => String(v ?? '').trim().slice(0, max);
const num = (v, min = 0, max = 1e9) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : NaN; };
const hex = (v, d = '#c9a043') => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : d);
const lista = (v, max) => (Array.isArray(v) ? v : []).slice(0, max);
const archivo = (u) => /^(https:\/\/|\/uploads\/|fotos\/|modelos\/|data:image\/)/.test(u);
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

export function crearServicio(db, { uid = () => crypto.randomUUID(), now = () => Date.now(), alPedir = null } = {}) {
  const ajustes = async () => {
    const { heroAccent, ...s } = await db.getSetting('site', {});
    // la versión anterior guardaba el título de la portada en dos partes
    if (heroAccent && s.heroTitle) s.heroTitle += ' ' + heroAccent;
    return { ...SEMILLA.settings, ...s };
  };
  const categorias = async () => (await db.all('categories')).sort((a, b) => a.position - b.position);
  const productos = async () => (await db.all('products')).sort((a, b) => b.createdAt - a.createdAt);

  async function limpiarProducto(b, prev) {
    const name = txt(b.name, 140);
    if (!name) throw new DatoInvalido('El producto necesita un nombre.');
    const cat = (await categorias()).find((c) => c.id === b.category);
    if (!cat) throw new DatoInvalido('Elegí una categoría.');
    const price = num(b.price), oldPrice = num(b.oldPrice || 0), cost = num(b.cost || 0), stock = Math.round(num(b.stock ?? 0, 0, 1e6));
    if ([price, oldPrice, cost, stock].some(Number.isNaN)) throw new DatoInvalido('Revisá los números: precio, costo y stock.');
    return {
      id: prev?.id || (slug(name) || 'producto') + '-' + uid().slice(0, 4),
      sku: txt(b.sku, 30), name, category: cat.id, sub: cat.subs.includes(b.sub) ? b.sub : '',
      price, oldPrice: oldPrice > price ? oldPrice : 0, cost, stock,
      description: txt(b.description, 2000),
      specs: lista(b.specs, 20).map((s) => [txt(s?.[0], 40), txt(s?.[1], 120)]).filter((s) => s[0] && s[1]),
      colors: lista(b.colors, 8).map((c) => ({ name: txt(c?.name, 30), hex: hex(c?.hex, '#141414') })).filter((c) => c.name),
      images: lista(b.images, 8).map(String).filter(archivo),
      model: archivo(String(b.model || '')) ? String(b.model) : '',
      featured: !!b.featured, active: b.active !== false,
      createdAt: prev?.createdAt || now(),
    };
  }

  async function moverStock(order, signo) {
    for (const it of order.items) {
      const p = await db.get('products', it.id);
      if (p) await db.put('products', { ...p, stock: Math.max(0, p.stock + signo * it.qty) });
    }
  }

  return {
    /* ----- público ----- */
    async sitio() {
      const [settings, categories, products] = await Promise.all([ajustes(), categorias(), productos()]);
      return { settings, categories, products: products.filter((p) => p.active).map(({ cost, ...p }) => p) };
    },

    async crearPedido(b) {
      const name = txt(b.name, 80), phone = txt(b.phone, 40);
      if (!name) throw new DatoInvalido('Escribí tu nombre.');
      if (phone.replace(/\D/g, '').length < 8) throw new DatoInvalido('Escribí un teléfono con código de área.');
      const items = [];
      for (const it of lista(b.items, 60)) {
        const p = await db.get('products', String(it.id));
        const qty = Math.round(num(it.qty, 1, 999));
        if (!p || !p.active) throw new DatoInvalido('Un producto de tu pedido ya no está disponible. Sacalo y volvé a enviar.');
        if (p.stock < qty) throw new DatoInvalido(p.stock ? `De “${p.name}” quedan ${p.stock}. Ajustá la cantidad.` : `“${p.name}” se quedó sin stock.`);
        // el precio sale siempre de la base, nunca del navegador
        items.push({ id: p.id, sku: p.sku, name: p.name, color: txt(it.color, 30), qty, price: p.price, cost: p.cost });
      }
      if (!items.length) throw new DatoInvalido('Tu pedido está vacío.');
      const o = await db.insertOrder({
        id: uid(), createdAt: now(), status: 'nuevo', name, phone, city: txt(b.city, 60), note: txt(b.note, 500),
        items, total: items.reduce((a, i) => a + i.price * i.qty, 0), adminNote: '',
      });
      // el aviso al dueño nunca puede hacer fallar un pedido que ya quedó guardado
      if (alPedir) await alPedir(o).catch((e) => console.error('Aviso de pedido:', e.message));
      return { number: o.number, total: o.total };
    },

    async evento(b) {
      const type = String(b.type);
      if (!EVENTOS.includes(type)) throw new DatoInvalido('Evento desconocido.');
      const t = now();
      await db.countEvent({ day: claveDia(t), hour: horaDe(t), type, ref: txt(b.ref, 60).toLowerCase() });
      return { ok: true };
    },

    async consultar(b) {
      const r = { id: uid(), createdAt: now(), name: txt(b.name, 80), contact: txt(b.contact, 120), text: txt(b.text, 1000), read: false };
      if (!r.name || !r.contact || !r.text) throw new DatoInvalido('Completá los tres campos para que podamos responderte.');
      await db.put('inquiries', r);
      return { ok: true };
    },

    /* ----- panel ----- */
    async panel() {
      const [settings, categories, products, orders, inquiries] = await Promise.all([ajustes(), categorias(), productos(), db.all('orders'), db.all('inquiries')]);
      const rec = (a, b) => b.createdAt - a.createdAt;
      return { settings, categories, products, orders: orders.sort(rec), inquiries: inquiries.sort(rec) };
    },

    async metricas(days) {
      const d = [7, 30, 90].includes(+days) ? +days : 30;
      const desde = claveDia(now() - 2 * d * 86400000);
      const [products, categories, orders, events] = await Promise.all([productos(), categorias(), db.all('orders'), db.events(desde)]);
      return calcularMetricas({ products, categories, orders, events, days: d, now: now() });
    },

    async guardarProducto(b, id) {
      const prev = id ? await db.get('products', id) : null;
      if (id && !prev) throw new DatoInvalido('Ese producto ya no existe.', 404);
      const p = await limpiarProducto({ ...prev, ...b }, prev);
      await db.put('products', p);
      return p;
    },
    async borrarProducto(id) { await db.del('products', id); return { ok: true }; },

    async guardarCategorias(list) {
      const cats = lista(list, 30).map((c, i) => ({
        id: txt(c.id, 40) || slug(txt(c.name, 40)) || uid().slice(0, 8),
        name: txt(c.name, 40), position: i,
        subs: [...new Set(lista(c.subs, 20).map((s) => txt(s, 40)).filter(Boolean))],
      }));
      if (cats.some((c) => !c.name)) throw new DatoInvalido('Hay una categoría sin nombre.');
      if (new Set(cats.map((c) => c.id)).size !== cats.length) throw new DatoInvalido('Hay dos categorías con el mismo nombre.');
      const viejas = await categorias();
      const fuera = viejas.filter((v) => !cats.some((c) => c.id === v.id));
      if (fuera.length) {
        const usados = await productos();
        const f = fuera.find((v) => usados.some((p) => p.category === v.id));
        if (f) throw new DatoInvalido(`“${f.name}” todavía tiene productos. Movelos a otra categoría antes de borrarla.`, 409);
      }
      for (const c of cats) await db.put('categories', c);
      for (const v of fuera) await db.del('categories', v.id);
      return cats;
    },

    async actualizarPedido(id, b) {
      const o = await db.get('orders', id);
      if (!o) throw new DatoInvalido('Ese pedido no existe.', 404);
      const status = ESTADOS.includes(b.status) ? b.status : o.status;
      // el stock se descuenta al confirmar y vuelve si se cancela
      const antes = VENDIDOS.includes(o.status), ahora = VENDIDOS.includes(status);
      if (antes !== ahora) await moverStock(o, ahora ? -1 : 1);
      const r = { ...o, status, adminNote: b.adminNote === undefined ? o.adminNote : txt(b.adminNote, 500) };
      await db.put('orders', r);
      return r;
    },

    async leerConsulta(id, read) {
      const c = await db.get('inquiries', id);
      if (!c) throw new DatoInvalido('Esa consulta no existe.', 404);
      const r = { ...c, read: !!read };
      await db.put('inquiries', r);
      return r;
    },

    async guardarAjustes(b) {
      const d = SEMILLA.settings;
      const s = {
        storeName: txt(b.storeName, 60) || d.storeName,
        logo: archivo(String(b.logo || '')) ? String(b.logo) : '',
        whatsapp: txt(b.whatsapp, 30).replace(/\D/g, ''),
        email: txt(b.email, 120), instagram: txt(b.instagram, 60).replace(/^@/, ''),
        notice: txt(b.notice, 140), currency: b.currency === 'ARS' ? 'ARS' : 'USD',
        heroTitle: txt(b.heroTitle, 60) || d.heroTitle, heroText: txt(b.heroText, 200) || d.heroText,
        faq: lista(b.faq, 12).map((f) => ({ q: txt(f?.q, 120), a: txt(f?.a, 600) })).filter((f) => f.q && f.a),
      };
      await db.setSetting('site', s);
      return s;
    },

    async cargarEjemplos() {
      if ((await db.all('products')).length) throw new DatoInvalido('Ya hay productos cargados.', 409);
      const cats = await categorias();
      for (const [i, c] of SEMILLA.categories.entries()) if (!cats.some((x) => x.id === c.id && x.subs?.length)) await db.put('categories', { ...c, position: i });
      for (const p of SEMILLA.products) await db.put('products', p);
      return { ok: true };
    },
  };
}
