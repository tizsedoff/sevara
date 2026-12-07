import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Carga simple del archivo .env (sin dependencias)
try {
  fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/).forEach((l) => {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);
    if (m && !l.trim().startsWith('#') && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch {}
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS = path.join(__dirname, 'uploads');
const DIST = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3001;
// La clave inicial es "sevara". El valor de ejemplo antiguo se ignora.
const ENV_PASSWORD =
  process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD !== 'cambia-esta-clave' ? process.env.ADMIN_PASSWORD : 'sevara';
const SESSION_MS = 12 * 60 * 60 * 1000;

fs.mkdirSync(UPLOADS, { recursive: true });

/* ---------- almacenamiento en JSON ---------- */
const file = (n) => path.join(DATA_DIR, n);
const load = (n, fallback) => {
  try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch { return fallback; }
};
const save = (n, d) => {
  const tmp = file(n) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, file(n));
};

const DEFAULT_SETTINGS = { storeName: 'SEVARA', whatsapp: '', email: '', instagram: '', notice: '', currency: 'USD' };
const getSettings = () => ({ ...DEFAULT_SETTINGS, ...load('settings.json', {}) });
const getCategories = () => load('categories.json', []);
const getProducts = () =>
  load('products.json', []).map((p) => ({
    ...p,
    images: Array.isArray(p.images) ? p.images : p.image ? [p.image] : [],
    available: p.available !== false,
    createdAt: p.createdAt || 0,
  }));

/* ---------- autenticación ---------- */
const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const checkPassword = (pw) => {
  const a = load('auth.json', null);
  return a ? same(hashPw(pw, a.salt), a.hash) : same(pw, ENV_PASSWORD);
};

const sessions = new Map();
const fails = new Map();
const blocked = (ip) => {
  const f = fails.get(ip);
  return !!f && f.n >= 5 && Date.now() - f.t < 10 * 60 * 1000;
};
const auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  const exp = sessions.get(t);
  if (exp && exp > Date.now()) return next();
  sessions.delete(t);
  res.status(401).json({ error: 'Sesión vencida. Entrá de nuevo.' });
};

/* ---------- validaciones ---------- */
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cleanImages = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .map((u) => String(u))
    .filter((u) => u.startsWith('/uploads/') || /^https?:\/\//.test(u))
    .slice(0, 6);

function cleanProduct(b, id, createdAt) {
  const name = str(b.name, 140);
  if (!name) return { error: 'El producto necesita un nombre.' };
  if (!getCategories().some((c) => c.id === b.category)) return { error: 'Elegí una categoría válida.' };
  const price = Number(b.price);
  if (!(price >= 0)) return { error: 'El precio no es válido.' };
  return {
    value: {
      id,
      name,
      category: b.category,
      price,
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
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS, { maxAge: '7d' }));

app.post('/api/login', (req, res) => {
  const ip = req.ip;
  if (blocked(ip)) return res.status(429).json({ error: 'Demasiados intentos. Esperá 10 minutos.' });
  if (checkPassword(String(req.body?.password || ''))) {
    fails.delete(ip);
    const token = crypto.randomUUID();
    sessions.set(token, Date.now() + SESSION_MS);
    return res.json({ token });
  }
  const f = fails.get(ip);
  fails.set(ip, { n: f && Date.now() - f.t < 10 * 60 * 1000 ? f.n + 1 : 1, t: Date.now() });
  res.status(401).json({ error: 'Contraseña incorrecta.' });
});

app.post('/api/password', auth, (req, res) => {
  const { current, next } = req.body || {};
  if (!checkPassword(String(current || ''))) return res.status(400).json({ error: 'La contraseña actual no es correcta.' });
  if (String(next || '').length < 8) return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
  const salt = crypto.randomBytes(16).toString('hex');
  save('auth.json', { salt, hash: hashPw(String(next), salt) });
  res.json({ ok: true });
});

/* ajustes */
app.get('/api/settings', (_req, res) => res.json(getSettings()));
app.put('/api/settings', auth, (req, res) => {
  const b = req.body || {};
  const s = {
    storeName: str(b.storeName, 60) || 'SEVARA',
    whatsapp: str(b.whatsapp, 30).replace(/[^\d]/g, ''),
    email: str(b.email, 120),
    instagram: str(b.instagram, 60).replace(/^@/, ''),
    notice: str(b.notice, 140),
    currency: b.currency === 'ARS' ? 'ARS' : 'USD',
  };
  save('settings.json', s);
  res.json(s);
});

/* categorías */
app.get('/api/categories', (_req, res) => res.json(getCategories()));
app.post('/api/categories', auth, (req, res) => {
  const name = str(req.body?.name, 40);
  if (!name) return res.status(400).json({ error: 'Escribí un nombre.' });
  const all = getCategories();
  if (all.some((c) => c.name.toLowerCase() === name.toLowerCase())) return res.status(400).json({ error: 'Esa categoría ya existe.' });
  all.push({ id: crypto.randomUUID().slice(0, 8), name });
  save('categories.json', all);
  res.json(all);
});
app.post('/api/categories/reorder', auth, (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const all = getCategories();
  const sorted = ids.map((id) => all.find((c) => c.id === id)).filter(Boolean);
  all.forEach((c) => { if (!sorted.includes(c)) sorted.push(c); });
  save('categories.json', sorted);
  res.json(sorted);
});
app.put('/api/categories/:id', auth, (req, res) => {
  const name = str(req.body?.name, 40);
  const all = getCategories();
  const c = all.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ error: 'No existe.' });
  if (!name) return res.status(400).json({ error: 'Escribí un nombre.' });
  if (all.some((x) => x.id !== c.id && x.name.toLowerCase() === name.toLowerCase())) return res.status(400).json({ error: 'Esa categoría ya existe.' });
  c.name = name;
  save('categories.json', all);
  res.json(all);
});
app.delete('/api/categories/:id', auth, (req, res) => {
  const all = getCategories();
  if (!all.some((c) => c.id === req.params.id)) return res.status(404).json({ error: 'No existe.' });
  const products = getProducts();
  const used = products.filter((p) => p.category === req.params.id);
  const moveTo = String(req.query.moveTo || '');
  if (used.length) {
    if (!moveTo || moveTo === req.params.id || !all.some((c) => c.id === moveTo))
      return res.status(409).json({ error: 'Elegí a qué categoría mover los productos.' });
    save('products.json', products.map((p) => (p.category === req.params.id ? { ...p, category: moveTo } : p)));
  }
  save('categories.json', all.filter((c) => c.id !== req.params.id));
  res.json({ ok: true });
});

/* productos */
app.get('/api/products', (_req, res) => res.json(getProducts().filter((p) => p.active)));
app.get('/api/products/:id', (req, res) => {
  const p = getProducts().find((x) => x.id === req.params.id && x.active);
  p ? res.json(p) : res.status(404).json({ error: 'Producto no disponible.' });
});
app.get('/api/admin/products', auth, (_req, res) => res.json(getProducts()));
app.post('/api/products', auth, (req, res) => {
  const r = cleanProduct(req.body || {}, crypto.randomUUID(), Date.now());
  if (r.error) return res.status(400).json({ error: r.error });
  save('products.json', [r.value, ...getProducts()]);
  res.json(r.value);
});
app.put('/api/products/:id', auth, (req, res) => {
  const all = getProducts();
  const i = all.findIndex((p) => p.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No existe.' });
  const r = cleanProduct(req.body || {}, req.params.id, all[i].createdAt);
  if (r.error) return res.status(400).json({ error: r.error });
  all[i] = r.value;
  save('products.json', all);
  res.json(r.value);
});
app.delete('/api/products/:id', auth, (req, res) => {
  save('products.json', getProducts().filter((p) => p.id !== req.params.id));
  res.json({ ok: true });
});

/* imágenes */
app.post('/api/upload', auth, (req, res) => {
  const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(req.body?.dataUrl || '');
  if (!m) return res.status(400).json({ error: 'Imagen inválida.' });
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 7 * 1024 * 1024) return res.status(400).json({ error: 'La imagen pesa demasiado.' });
  const name = crypto.randomUUID() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
  fs.writeFileSync(path.join(UPLOADS, name), buf);
  res.json({ url: '/uploads/' + name });
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(400).json({ error: 'Pedido inválido.' });
});

app.listen(PORT, () => console.log('SEVARA en http://localhost:' + PORT));
