import express from 'express';
import crypto from 'crypto';
import { DEFAULT_SETTINGS, SEED_CATEGORIES, SEED_PRODUCTS } from './seed.js';
import { get, set, saveImage, loadImage, StorageError } from './store.js';

const SESSION_MS = 12 * 60 * 60 * 1000;
const LEGACY_PW = 'cambia-esta-clave';
const envPassword = () => {
  const v = process.env.ADMIN_PASSWORD;
  return v && v !== LEGACY_PW ? v : 'sevara';
};

/* ---------- datos ---------- */
const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...(await get('settings', {})) });
const getCategories = () => get('categories', SEED_CATEGORIES);
const getProducts = async () =>
  (await get('products', SEED_PRODUCTS)).map((p) => ({
    ...p,
    images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
    available: p.available !== false,
    createdAt: p.createdAt || 0,
  }));

/* ---------- autenticación (sin estado: la sesión es un token firmado) ---------- */
const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const secret = () =>
  crypto.createHash('sha256')
    .update('sevara|' + (process.env.SESSION_SECRET || '') + (process.env.KV_REST_API_TOKEN || '') + envPassword())
    .digest();
const mac = (b) => crypto.createHmac('sha256', secret()).update(b).digest('base64url');
const makeToken = () => {
  const b = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS })).toString('base64url');
  return b + '.' + mac(b);
};
const validToken = (t) => {
  const [b, sig] = String(t || '').split('.');
  if (!b || !sig || !same(sig, mac(b))) return false;
  try { return JSON.parse(Buffer.from(b, 'base64url').toString()).exp > Date.now(); } catch { return false; }
};
const checkPassword = async (pw) => {
  const a = await get('auth', null);
  return a ? same(hashPw(pw, a.salt), a.hash) : same(pw, envPassword());
};

const fails = new Map();
const blocked = (ip) => {
  const f = fails.get(ip);
  return !!f && f.n >= 5 && Date.now() - f.t < 10 * 60 * 1000;
};
const auth = (req, res, next) => {
  if (validToken((req.headers.authorization || '').replace('Bearer ', ''))) return next();
  res.status(401).json({ error: 'Sesión vencida. Entrá de nuevo.' });
};
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/* ---------- validaciones ---------- */
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cleanImages = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .map((u) => String(u))
    .filter((u) => u.startsWith('/uploads/') || u.startsWith('/api/img/') || /^https?:\/\//.test(u))
    .slice(0, 6);

async function cleanProduct(b, id, createdAt) {
  const name = str(b.name, 140);
  if (!name) return { error: 'El producto necesita un nombre.' };
  if (!(await getCategories()).some((c) => c.id === b.category)) return { error: 'Elegí una categoría válida.' };
  const price = Number(b.price);
  if (!(price >= 0)) return { error: 'El precio no es válido.' };
  return {
    value: {
      id, name, category: b.category, price,
      currency: b.currency === 'ARS' ? 'ARS' : 'USD',
      description: str(b.description, 2000),
      images: cleanImages(b.images),
      active: b.active !== false,
      available: b.available !== false,
      createdAt,
    },
  };
}

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '4mb' }));

app.post('/api/login', wrap(async (req, res) => {
  const ip = req.ip;
  if (blocked(ip)) return res.status(429).json({ error: 'Demasiados intentos. Esperá 10 minutos.' });
  if (await checkPassword(String(req.body?.password || ''))) {
    fails.delete(ip);
    return res.json({ token: makeToken() });
  }
  const f = fails.get(ip);
  fails.set(ip, { n: f && Date.now() - f.t < 10 * 60 * 1000 ? f.n + 1 : 1, t: Date.now() });
  res.status(401).json({ error: 'Contraseña incorrecta.' });
}));

app.post('/api/password', auth, wrap(async (req, res) => {
  const { current, next } = req.body || {};
  if (!(await checkPassword(String(current || '')))) return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
  if (String(next || '').length < 8) return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
  const salt = crypto.randomBytes(16).toString('hex');
  await set('auth', { salt, hash: hashPw(String(next), salt) });
  res.json({ ok: true });
}));

/* ajustes */
app.get('/api/settings', wrap(async (_req, res) => res.json(await getSettings())));
app.put('/api/settings', auth, wrap(async (req, res) => {
  const b = req.body || {};
  const d = DEFAULT_SETTINGS;
  const s = {
    storeName: str(b.storeName, 60) || d.storeName,
    whatsapp: str(b.whatsapp, 30).replace(/[^\d]/g, ''),
    email: str(b.email, 120),
    instagram: str(b.instagram, 60).replace(/^@/, ''),
    notice: str(b.notice, 140),
    currency: b.currency === 'ARS' ? 'ARS' : 'USD',
    heroTitle: str(b.heroTitle, 60) || d.heroTitle,
    heroAccent: str(b.heroAccent, 60) || d.heroAccent,
    heroText: str(b.heroText, 220) || d.heroText,
  };
  await set('settings', s);
  res.json(s);
}));

/* categorías */
app.get('/api/categories', wrap(async (_req, res) => res.json(await getCategories())));
app.post('/api/categories', auth, wrap(async (req, res) => {
  const name = str(req.body?.name, 40);
  if (!name) return res.status(400).json({ error: 'Escribí un nombre.' });
  const all = await getCategories();
  if (all.some((c) => c.name.toLowerCase() === name.toLowerCase())) return res.status(400).json({ error: 'Esa categoría ya existe.' });
  all.push({ id: crypto.randomUUID().slice(0, 8), name });
  await set('categories', all);
  res.json(all);
}));
app.post('/api/categories/reorder', auth, wrap(async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const all = await getCategories();
  const sorted = ids.map((id) => all.find((c) => c.id === id)).filter(Boolean);
  all.forEach((c) => { if (!sorted.includes(c)) sorted.push(c); });
  await set('categories', sorted);
  res.json(sorted);
}));
app.put('/api/categories/:id', auth, wrap(async (req, res) => {
  const name = str(req.body?.name, 40);
  const all = await getCategories();
  const c = all.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'No existe.' });
  if (!name) return res.status(400).json({ error: 'Escribí un nombre.' });
  if (all.some((x) => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) return res.status(400).json({ error: 'Esa categoría ya existe.' });
  c.name = name;
  await set('categories', all);
  res.json(all);
}));
app.delete('/api/categories/:id', auth, wrap(async (req, res) => {
  const all = await getCategories();
  if (!all.some((c) => c.id === req.params.id)) return res.status(404).json({ error: 'No existe.' });
  const products = await getProducts();
  const used = products.filter((p) => p.category === req.params.id);
  const moveTo = String(req.query.moveTo || '');
  if (used.length) {
    if (!moveTo || moveTo === req.params.id || !all.some((c) => c.id === moveTo))
      return res.status(409).json({ error: 'Elegí a qué categoría mover los productos.' });
    await set('products', products.map((p) => (p.category === req.params.id ? { ...p, category: moveTo } : p)));
  }
  await set('categories', all.filter((c) => c.id !== req.params.id));
  res.json({ ok: true });
}));

/* productos */
app.get('/api/products', wrap(async (_req, res) => res.json((await getProducts()).filter((p) => p.active))));
app.get('/api/products/:id', wrap(async (req, res) => {
  const p = (await getProducts()).find((x) => x.id === req.params.id && x.active);
  p ? res.json(p) : res.status(404).json({ error: 'Producto no disponible.' });
}));
app.get('/api/admin/products', auth, wrap(async (_req, res) => res.json(await getProducts())));
app.post('/api/products', auth, wrap(async (req, res) => {
  const r = await cleanProduct(req.body || {}, crypto.randomUUID(), Date.now());
  if (r.error) return res.status(400).json({ error: r.error });
  await set('products', [r.value, ...(await getProducts())]);
  res.json(r.value);
}));
app.put('/api/products/:id', auth, wrap(async (req, res) => {
  const all = await getProducts();
  const i = all.findIndex((p) => p.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No existe.' });
  const r = await cleanProduct(req.body || {}, req.params.id, all[i].createdAt);
  if (r.error) return res.status(400).json({ error: r.error });
  all[i] = r.value;
  await set('products', all);
  res.json(r.value);
}));
app.delete('/api/products/:id', auth, wrap(async (req, res) => {
  await set('products', (await getProducts()).filter((p) => p.id !== req.params.id));
  res.json({ ok: true });
}));

/* imágenes */
app.post('/api/upload', auth, wrap(async (req, res) => {
  const m = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/.exec(req.body?.dataUrl || '');
  if (!m) return res.status(400).json({ error: 'Imagen inválida.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 700 * 1024) return res.status(400).json({ error: 'La imagen pesa demasiado (máximo 700 KB). Probá con una más chica.' });
  const mime = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
  res.json({ url: await saveImage(crypto.randomUUID(), mime, buf) });
}));
app.get('/api/img/:id', wrap(async (req, res) => {
  const img = /^[a-f0-9-]{36}$/.test(req.params.id) ? await loadImage(req.params.id) : null;
  if (!img) return res.status(404).end();
  res.set('Content-Type', img.mime).set('Cache-Control', 'public, max-age=31536000, immutable').send(img.buf);
}));

app.use('/api', (_req, res) => res.status(404).json({ error: 'No existe.' }));
app.use((err, _req, res, _next) => {
  if (!(err instanceof StorageError)) console.error(err);
  res.status(err instanceof StorageError ? 503 : 400).json({ error: err instanceof StorageError ? err.message : 'Pedido inválido.' });
});

export default app;
