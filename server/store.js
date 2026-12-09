// Almacenamiento: Supabase si está configurado; si no, archivos locales (solo desarrollo).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { SEED_CATEGORIES, SEED_PRODUCTS } from './seed.js';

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
export const usingSupabase = () => {
  const e = env();
  return !!(e.url && e.key);
};

/* ---------- normalización ---------- */
const norm = (r) => ({
  id: r.id,
  name: r.name,
  category: r.category,
  price: Number(r.price) || 0,
  currency: r.currency || 'USD',
  description: r.description || '',
  images: Array.isArray(r.images) ? r.images : r.image ? [r.image] : [],
  active: r.active !== false,
  available: r.available !== false,
  createdAt: Number(r.created_at ?? r.createdAt) || 0,
});
const toRow = (p) => ({
  id: p.id, name: p.name, category: p.category, price: p.price, currency: p.currency,
  description: p.description, images: p.images, active: p.active, available: p.available, created_at: p.createdAt,
});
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
  try {
    r = await fetch(url + pathname, { method, headers: h, body: payload });
  } catch {
    throw new StorageError('No se pudo conectar con Supabase. Revisá SUPABASE_URL.');
  }
  const text = await r.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* respuesta vacía */ }
  if (!r.ok) {
    const code = json?.code || '';
    const msg = json?.message || json?.error || '';
    if (code === 'PGRST205' || code === '42P01')
      throw new StorageError('Faltan crear las tablas en Supabase. Ejecutá supabase/schema.sql en el SQL Editor.');
    if (/bucket/i.test(msg) && /not found/i.test(msg))
      throw new StorageError('Falta la carpeta de fotos en Supabase. Ejecutá supabase/schema.sql en el SQL Editor.');
    if (r.status === 401 || r.status === 403 || code === '42501')
      throw new StorageError('Supabase rechazó la clave. Revisá SUPABASE_SERVICE_ROLE_KEY.');
    throw new StorageError(msg || 'Error de Supabase (' + r.status + ').');
  }
  return json;
}
const MIN = { Prefer: 'return=minimal' };
const UPSERT = { Prefer: 'resolution=merge-duplicates,return=minimal' };

const supa = {
  async listProducts() {
    return (await sb('/rest/v1/products?select=*&order=created_at.desc')).map(norm);
  },
  async getProduct(id) {
    const rows = await sb(`/rest/v1/products?select=*&id=eq.${enc(id)}&limit=1`);
    return rows[0] ? norm(rows[0]) : null;
  },
  async saveProduct(p) {
    await sb('/rest/v1/products?on_conflict=id', { method: 'POST', body: [toRow(p)], headers: UPSERT });
  },
  async removeProduct(id) {
    await sb(`/rest/v1/products?id=eq.${enc(id)}`, { method: 'DELETE', headers: MIN });
  },
  async moveProducts(from, to) {
    await sb(`/rest/v1/products?category=eq.${enc(from)}`, { method: 'PATCH', body: { category: to }, headers: MIN });
  },
  async listCategories() {
    return (await sb('/rest/v1/categories?select=id,name&order=position.asc')).map((c) => ({ id: c.id, name: c.name }));
  },
  async saveCategories(list) {
    if (list.length) {
      await sb('/rest/v1/categories?on_conflict=id', {
        method: 'POST',
        body: list.map((c, i) => ({ id: c.id, name: c.name, position: i })),
        headers: UPSERT,
      });
    }
    const keep = list.map((c) => c.id).filter((id) => /^[\w-]+$/.test(id));
    const filter = keep.length ? `id=not.in.(${keep.join(',')})` : 'id=not.is.null';
    await sb(`/rest/v1/categories?${filter}`, { method: 'DELETE', headers: MIN });
  },
  async getSetting(key, fallback) {
    const rows = await sb(`/rest/v1/settings?select=value&key=eq.${enc(key)}&limit=1`);
    return rows[0] ? rows[0].value : fallback;
  },
  async setSetting(key, value) {
    await sb('/rest/v1/settings?on_conflict=key', { method: 'POST', body: [{ key, value }], headers: UPSERT });
  },
  async saveImage(id, mime, buf) {
    const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
    const name = `${id}.${ext}`;
    await sb('/storage/v1/object/products/' + name, {
      method: 'POST',
      body: buf,
      headers: { 'Content-Type': mime, 'x-upsert': 'true' },
    });
    return `${env().url}/storage/v1/object/public/products/${name}`;
  },
};

/* ---------- local (archivos JSON) ---------- */
const fileOf = (n) => path.join(DATA, n.replace(/[^a-z0-9_-]/gi, '_') + '.json');
const readJson = (n, fallback) => {
  try { return JSON.parse(fs.readFileSync(fileOf(n), 'utf8')); } catch { return fallback; }
};
const writeJson = (n, v) => {
  if (process.env.VERCEL) throw new StorageError(NO_DB);
  fs.mkdirSync(DATA, { recursive: true });
  const tmp = fileOf(n) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(v, null, 2));
  fs.renameSync(tmp, fileOf(n));
};

const local = {
  async listProducts() {
    return readJson('products', SEED_PRODUCTS).map(norm).sort((a, b) => b.createdAt - a.createdAt);
  },
  async getProduct(id) {
    return (await local.listProducts()).find((p) => p.id === id) || null;
  },
  async saveProduct(p) {
    const all = await local.listProducts();
    const i = all.findIndex((x) => x.id === p.id);
    if (i >= 0) all[i] = p; else all.unshift(p);
    writeJson('products', all);
  },
  async removeProduct(id) {
    writeJson('products', (await local.listProducts()).filter((p) => p.id !== id));
  },
  async moveProducts(from, to) {
    writeJson('products', (await local.listProducts()).map((p) => (p.category === from ? { ...p, category: to } : p)));
  },
  async listCategories() {
    return readJson('categories', SEED_CATEGORIES);
  },
  async saveCategories(list) {
    writeJson('categories', list);
  },
  async getSetting(key, fallback) {
    return readJson('setting-' + key, fallback);
  },
  async setSetting(key, value) {
    writeJson('setting-' + key, value);
  },
  async saveImage(id, mime, buf) {
    if (process.env.VERCEL) throw new StorageError(NO_DB);
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const name = id + '.' + (mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1]);
    fs.writeFileSync(path.join(UPLOADS_DIR, name), buf);
    return '/uploads/' + name;
  },
};

const B = () => (usingSupabase() ? supa : local);
export const listProducts = () => B().listProducts();
export const getProduct = (id) => B().getProduct(id);
export const saveProduct = (p) => B().saveProduct(p);
export const removeProduct = (id) => B().removeProduct(id);
export const moveProducts = (a, b) => B().moveProducts(a, b);
export const listCategories = () => B().listCategories();
export const saveCategories = (l) => B().saveCategories(l);
export const getSetting = (k, f) => B().getSetting(k, f);
export const setSetting = (k, v) => B().setSetting(k, v);
export const saveImage = (id, mime, buf) => B().saveImage(id, mime, buf);
