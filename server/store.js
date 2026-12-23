// Almacenamiento: Supabase si está configurado; si no, archivos locales (solo desarrollo).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import SEMILLA from '../shared/semilla.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(dir, 'data');
export const UPLOADS_DIR = path.join(dir, 'uploads');

export class StorageError extends Error {}
const NO_DB =
  'Falta conectar Supabase. Cargá SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Vercel (Settings → Environment Variables) y volvé a desplegar.';

const env = () => ({
  url: (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, ''),
  key: process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '',
});
export const usingSupabase = () => { const e = env(); return !!(e.url && e.key); };

/* ---------- camelCase <-> snake_case ---------- */
const snake = (k) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const camel = (k) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const NUMERICOS = ['price', 'oldPrice', 'cost', 'stock', 'createdAt', 'total', 'number', 'position'];
const aFila = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [snake(k), v]));
const deFila = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => { const c = camel(k); return [c, NUMERICOS.includes(c) ? Number(v) || 0 : v]; }));
const enc = encodeURIComponent;

/* ---------- Supabase (REST) ---------- */
async function sb(pathname, { method = 'GET', body, headers = {} } = {}) {
  const { url, key } = env();
  const h = { apikey: key, ...headers };
  if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key; // clave antigua (JWT)
  let payload = body;
  if (body !== undefined && !Buffer.isBuffer(body)) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let r;
  try { r = await fetch(url + pathname, { method, headers: h, body: payload }); }
  catch { throw new StorageError('No se pudo conectar con Supabase. Revisá SUPABASE_URL.'); }
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* respuesta vacía */ }
  if (!r.ok) {
    const code = json?.code || '';
    const msg = json?.message || json?.error || '';
    if (['PGRST205', 'PGRST204', 'PGRST202', '42P01', '42703'].includes(code))
      throw new StorageError('La base de datos está desactualizada. Ejecutá supabase/schema.sql en el SQL Editor de Supabase.');
    if (/bucket/i.test(msg) && /not found/i.test(msg))
      throw new StorageError('Falta la carpeta de fotos en Supabase. Ejecutá supabase/schema.sql en el SQL Editor.');
    if (r.status === 401 || r.status === 403 || code === '42501')
      throw new StorageError('Supabase rechazó la clave. Revisá SUPABASE_SERVICE_ROLE_KEY.');
    throw new StorageError(msg || 'Error de Supabase (' + r.status + ').');
  }
  return json;
}
/** PostgREST devuelve de a 1000 filas: se piden páginas hasta terminar. */
async function todas(consulta) {
  const out = [];
  for (let desde = 0; ; desde += 1000) {
    const p = await sb(`${consulta}&limit=1000&offset=${desde}`);
    out.push(...p);
    if (p.length < 1000) return out;
  }
}
const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };
const ORDEN = { products: 'id', categories: 'id', orders: 'id', inquiries: 'id' };

const supa = {
  all: async (t) => (await todas(`/rest/v1/${t}?select=*&order=${ORDEN[t]}.asc`)).map(deFila),
  get: async (t, id) => { const r = await sb(`/rest/v1/${t}?select=*&id=eq.${enc(id)}&limit=1`); return r[0] ? deFila(r[0]) : null; },
  put: (t, o) => sb(`/rest/v1/${t}?on_conflict=id`, { method: 'POST', body: [aFila(o)], headers: UPSERT }),
  del: (t, id) => sb(`/rest/v1/${t}?id=eq.${enc(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }),
  insertOrder: async (o) => deFila((await sb('/rest/v1/orders', { method: 'POST', body: [aFila(o)], headers: { Prefer: 'return=representation' } }))[0]),
  countEvent: (e) => sb('/rest/v1/rpc/contar_evento', { method: 'POST', body: { p_day: e.day, p_hour: e.hour, p_type: e.type, p_ref: e.ref } }),
  events: (desde) => todas(`/rest/v1/events?select=day,hour,type,ref,n&day=gte.${desde}&order=day,hour,type,ref`),
  async getSetting(key, fallback) {
    const rows = await sb(`/rest/v1/settings?select=value&key=eq.${enc(key)}&limit=1`);
    return rows[0] ? rows[0].value : fallback;
  },
  setSetting: (key, value) => sb('/rest/v1/settings?on_conflict=key', { method: 'POST', body: [{ key, value }], headers: UPSERT }),
  async saveImage(id, mime, buf) {
    const name = `${id}.${mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1]}`;
    await sb('/storage/v1/object/products/' + name, { method: 'POST', body: buf, headers: { 'Content-Type': mime, 'x-upsert': 'true', 'cache-control': 'max-age=31536000' } });
    return `${env().url}/storage/v1/object/public/products/${name}`;
  },
};

/* ---------- local (archivos JSON) ---------- */
const fileOf = (n) => path.join(DATA, n.replace(/[^a-z0-9_-]/gi, '_') + '.json');
const readJson = (n, fallback) => { try { return JSON.parse(fs.readFileSync(fileOf(n), 'utf8')); } catch { return structuredClone(fallback); } };
const writeJson = (n, v) => {
  if (process.env.VERCEL) throw new StorageError(NO_DB);
  fs.mkdirSync(DATA, { recursive: true });
  const tmp = fileOf(n) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2));
  fs.renameSync(tmp, fileOf(n));
};
const INICIAL = { products: SEMILLA.products, categories: SEMILLA.categories.map((c, i) => ({ ...c, position: i })), orders: [], inquiries: [], events: [] };

const local = {
  all: async (t) => readJson(t, INICIAL[t]),
  get: async (t, id) => readJson(t, INICIAL[t]).find((x) => x.id === id) || null,
  async put(t, o) {
    const l = readJson(t, INICIAL[t]), i = l.findIndex((x) => x.id === o.id);
    if (i >= 0) l[i] = o; else l.push(o);
    writeJson(t, l);
  },
  del: async (t, id) => writeJson(t, readJson(t, INICIAL[t]).filter((x) => x.id !== id)),
  async insertOrder(o) {
    const l = readJson('orders', []);
    const r = { ...o, number: 1 + Math.max(1000, ...l.map((x) => x.number)) };
    writeJson('orders', [...l, r]);
    return r;
  },
  async countEvent(e) {
    if (process.env.VERCEL) return; // sin base conectada no se cuentan visitas
    const l = readJson('events', []);
    const f = l.find((x) => x.day === e.day && x.hour === e.hour && x.type === e.type && x.ref === e.ref);
    if (f) f.n++; else l.push({ ...e, n: 1 });
    writeJson('events', l);
  },
  events: async (desde) => readJson('events', []).filter((e) => e.day >= desde),
  getSetting: async (k, f) => readJson('setting-' + k, f),
  setSetting: async (k, v) => writeJson('setting-' + k, v),
  async saveImage(id, mime, buf) {
    if (process.env.VERCEL) throw new StorageError(NO_DB);
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const name = id + '.' + (mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1]);
    fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
    return '/uploads/' + name;
  },
};

/** Elige el almacén en cada llamada, así funciona aunque las variables se carguen después. */
export const store = new Proxy({}, { get: (_, k) => (...a) => (usingSupabase() ? supa : local)[k](...a) });
