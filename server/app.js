import express from 'express';
import crypto from 'crypto';
import { store, StorageError, usingSupabase } from './store.js';
import { crearServicio, DatoInvalido } from '../shared/servicio.js';
import * as avisos from './avisos.js';

const tienda = crearServicio(store, { uid: () => crypto.randomUUID(), alPedir: avisos.pedidoNuevo });
const SESSION_MS = 12 * 60 * 60 * 1000;
/** Clave inicial del panel. En Vercel no hay clave por defecto: sin ADMIN_PASSWORD no se entra. */
const envPassword = () => {
  const v = process.env.ADMIN_PASSWORD;
  if (v && v !== 'cambia-esta-clave') return v;
  return process.env.VERCEL ? '' : 'sevara';
};

/* ---------- autenticación (sin estado: la sesión es un token firmado) ---------- */
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const secret = () =>
  crypto.createHash('sha256')
    .update('sevara|' + (process.env.SESSION_SECRET || '') + (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '') + envPassword())
    .digest();
const mac = (b) => crypto.createHmac('sha256', secret()).update(b).digest('base64url');
const makeToken = () => {
  const b = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_MS })).toString('base64url');
  return b + '.' + mac(b);
};
const validToken = (t) => {
  const [b, sig] = String(t || '').split('.');
  if (!envPassword() && !usingSupabase()) return false; // sin ningún secreto cargado no hay firma confiable
  if (!b || !sig || !same(sig, mac(b))) return false;
  try { return JSON.parse(Buffer.from(b, 'base64url').toString()).exp > Date.now(); } catch { return false; }
};
const checkPassword = async (pw) => {
  const a = await store.getSetting('auth', null);
  if (a) return same(hashPw(pw, a.salt), a.hash);
  if (!envPassword()) throw new DatoInvalido('Falta la clave del panel. Cargá ADMIN_PASSWORD en Vercel (Settings → Environment Variables) y volvé a desplegar.', 503);
  return same(pw, envPassword());
};

/* ---------- límites por IP (en memoria, por instancia) ---------- */
const golpes = new Map();
const limite = (nombre, max, minutos) => (req, res, next) => {
  const k = nombre + req.ip, t = Date.now(), g = golpes.get(k);
  if (!g || t - g.t > minutos * 60000) golpes.set(k, { n: 1, t });
  else if (++g.n > max) return res.status(429).json({ error: 'Demasiados intentos. Esperá unos minutos.' });
  if (golpes.size > 5000) golpes.clear();
  next();
};

/* ---------- app ---------- */
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

const ruta = (fn) => (req, res, next) => Promise.resolve(fn(req)).then((r) => res.json(r)).catch(next);
const auth = (req, res, next) =>
  validToken((req.headers.authorization || '').replace('Bearer ', '')) ? next() : res.status(401).json({ error: 'La sesión venció. Entrá de nuevo.' });

/* público */
app.get('/api/sitio', ruta(() => tienda.sitio()));
app.post('/api/pedidos', limite('pedido', 12, 10), ruta((q) => tienda.crearPedido(q.body || {})));
app.post('/api/consultas', limite('consulta', 6, 10), ruta((q) => tienda.consultar(q.body || {})));
app.post('/api/eventos', limite('evento', 240, 10), ruta((q) => tienda.evento(q.body || {})));

/* sesión */
app.post('/api/login', limite('login', 8, 10), ruta(async (q) => {
  if (!(await checkPassword(String(q.body?.password || '')))) throw new DatoInvalido('Contraseña incorrecta.', 401);
  return { token: makeToken() };
}));

/* panel: todo lo que sigue pide sesión */
const panel = express.Router();
panel.use(auth);
panel.get('/', ruta(() => tienda.panel()));
panel.get('/metricas', ruta((q) => tienda.metricas(q.query.dias)));
panel.post('/productos', ruta((q) => tienda.guardarProducto(q.body || {})));
panel.put('/productos/:id', ruta((q) => tienda.guardarProducto(q.body || {}, q.params.id)));
panel.delete('/productos/:id', ruta((q) => tienda.borrarProducto(q.params.id)));
panel.put('/categorias', ruta((q) => tienda.guardarCategorias(q.body)));
panel.put('/pedidos/:id', ruta((q) => tienda.actualizarPedido(q.params.id, q.body || {})));
panel.put('/consultas/:id', ruta((q) => tienda.leerConsulta(q.params.id, q.body?.read)));
panel.put('/ajustes', ruta((q) => tienda.guardarAjustes(q.body || {})));
panel.post('/ejemplos', ruta(() => tienda.cargarEjemplos()));
panel.get('/avisos', ruta(() => avisos.estado()));
panel.post('/avisos', ruta((q) => avisos.alta(q.body)));
panel.post('/avisos/baja', ruta((q) => avisos.baja([String(q.body?.fin || '')])));
panel.post('/avisos/prueba', ruta((q) => avisos.probar(q.body?.fin)));
panel.put('/clave', ruta(async (q) => {
  const { current, next } = q.body || {};
  if (!(await checkPassword(String(current || '')))) throw new DatoInvalido('La contraseña actual no es correcta.');
  if (String(next || '').length < 8) throw new DatoInvalido('La nueva contraseña debe tener al menos 8 caracteres.');
  const salt = crypto.randomBytes(16).toString('hex');
  await store.setSetting('auth', { salt, hash: hashPw(String(next), salt) });
  return { ok: true };
}));
panel.post('/fotos', ruta(async (q) => {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(q.body?.dataUrl || '');
  if (!m) throw new DatoInvalido('Ese archivo no es una imagen JPG, PNG o WebP.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 2.5 * 1024 * 1024) throw new DatoInvalido('La imagen pesa más de 2,5 MB. Probá con una más chica.');
  return { url: await store.saveImage(crypto.randomUUID(), m[1], buf) };
}));
app.use('/api/panel', panel);

/* ---------- al compartir un producto se ve su foto, su precio y su nombre ---------- */
// WhatsApp y las redes no ejecutan la web: a ellas (y solo a ellas) se les manda esta versión mínima
const VISTA = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|Discordbot|Slackbot|LinkedInBot/;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const origen = (req) => (process.env.SITE_URL || `${process.env.VERCEL ? 'https' : req.protocol}://${req.headers.host}`).replace(/\/$/, '');
app.get('/producto/:id', async (req, res, next) => {
  if (!VISTA.test(req.headers['user-agent'] || '')) return next();
  try {
    const { settings: s, products } = await tienda.sitio(), p = products.find((x) => x.id === req.params.id), url = origen(req);
    const abs = (x) => new URL(x || 'og.jpg', url + '/').href;
    const precio = p && (s.currency === 'ARS' ? '$ ' : 'US$ ') + new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(p.price);
    const t = p ? p.name : s.storeName, d = p ? `${precio}. ${p.stock ? p.description : 'Sin stock por ahora.'}`.slice(0, 200) : s.heroTitle;
    res.set('Cache-Control', 'public, max-age=300').status(p ? 200 : 404).send(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(t)}</title>
<meta name="description" content="${esc(d)}"><meta property="og:site_name" content="${esc(s.storeName)}"><meta property="og:type" content="${p ? 'product' : 'website'}">
<meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:image" content="${esc(abs(p?.images[0]))}">
<meta property="og:url" content="${esc(p ? `${url}/producto/${encodeURIComponent(p.id)}` : url)}"><meta name="twitter:card" content="summary_large_image"></head>
<body><h1>${esc(t)}</h1><p>${esc(d)}</p><p><a href="${esc(url)}">${esc(s.storeName)}</a></p></body></html>`);
  } catch (e) { next(e); }
});
app.get('/sitemap.xml', async (req, res, next) => {
  try {
    const { categories, products } = await tienda.sitio(), url = origen(req);
    const r = ['', '/catalogo', ...categories.filter((c) => products.some((p) => p.category === c.id)).map((c) => '/catalogo/' + c.id), ...products.map((p) => '/producto/' + encodeURIComponent(p.id))];
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${r.map((x) => `<url><loc>${esc(url + x)}</loc></url>`).join('\n')}\n</urlset>\n`);
  } catch (e) { next(e); }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'No existe.' }));
app.use((err, req, res, _next) => {
  if (err instanceof DatoInvalido) return res.status(err.status).json({ error: err.message });
  if (err instanceof StorageError) {
    console.error(err.message);
    // el detalle técnico es para el dueño; a la clientela, un mensaje que se entienda
    const interno = /^\/api\/(panel|login)/.test(req.originalUrl);
    return res.status(503).json({ error: interno ? err.message : 'No pudimos completar esto ahora. Probá de nuevo en unos minutos.' });
  }
  console.error(err);
  res.status(400).json({ error: 'No se pudo procesar el pedido.' });
});

export default app;
