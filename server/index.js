import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, 'data', 'products.json');
const UPLOADS = path.join(__dirname, 'uploads');
const DIST = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 3001;
const PASSWORD = process.env.ADMIN_PASSWORD || 'cambia-esta-clave';

fs.mkdirSync(UPLOADS, { recursive: true });
const tokens = new Set();

const read = () => JSON.parse(fs.readFileSync(DATA, 'utf8'));
const write = (d) => fs.writeFileSync(DATA, JSON.stringify(d, null, 2));
const clean = (b, id) => ({
  id,
  name: String(b.name || '').slice(0, 140),
  category: String(b.category || ''),
  price: Number(b.price) || 0,
  currency: String(b.currency || 'USD').slice(0, 5),
  description: String(b.description || '').slice(0, 2000),
  image: String(b.image || ''),
  featured: !!b.featured,
  active: b.active !== false,
});
const auth = (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (tokens.has(t)) return next();
  res.status(401).json({ error: 'No autorizado' });
};

const app = express();
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS));

app.post('/api/login', (req, res) => {
  const a = Buffer.from(String(req.body?.password || ''));
  const b = Buffer.from(PASSWORD);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
    const token = crypto.randomUUID();
    tokens.add(token);
    return res.json({ token });
  }
  res.status(401).json({ error: 'Contraseña incorrecta' });
});

app.get('/api/products', (_req, res) => res.json(read().filter((p) => p.active)));
app.get('/api/admin/products', auth, (_req, res) => res.json(read()));

app.post('/api/products', auth, (req, res) => {
  const all = read();
  const p = clean(req.body, crypto.randomUUID());
  all.unshift(p);
  write(all);
  res.json(p);
});

app.put('/api/products/:id', auth, (req, res) => {
  const all = read();
  const i = all.findIndex((p) => p.id === req.params.id);
  if (i < 0) return res.status(404).json({ error: 'No existe' });
  all[i] = clean(req.body, req.params.id);
  write(all);
  res.json(all[i]);
});

app.delete('/api/products/:id', auth, (req, res) => {
  write(read().filter((p) => p.id !== req.params.id));
  res.json({ ok: true });
});

app.post('/api/upload', auth, (req, res) => {
  const m = /^data:image\/(png|jpe?g|webp|gif);base64,(.+)$/.exec(req.body?.dataUrl || '');
  if (!m) return res.status(400).json({ error: 'Imagen inválida' });
  const name = crypto.randomUUID() + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]);
  fs.writeFileSync(path.join(UPLOADS, name), Buffer.from(m[2], 'base64'));
  res.json({ url: '/uploads/' + name });
});

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}

app.listen(PORT, () => console.log('SEVARA en http://localhost:' + PORT));
