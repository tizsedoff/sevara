// Almacenamiento: Upstash Redis (Vercel) si está configurado; si no, archivos locales.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(dir, 'data');
const UPLOADS = path.join(dir, 'uploads');

const cfg = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '',
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '',
});
export const usingRedis = () => !!(cfg().url && cfg().token);

export class StorageError extends Error {}
const NO_DB = 'Falta conectar la base de datos. En Vercel: Storage → Upstash Redis → conectar al proyecto y volver a desplegar.';

async function redis(cmd) {
  const { url, token } = cfg();
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new StorageError(j.error || 'No se pudo guardar en la base de datos.');
  return j.result;
}

const fileOf = (key) => path.join(DATA, key.replace(/[^a-z0-9_-]/gi, '_') + '.json');

export async function get(key, fallback) {
  if (usingRedis()) {
    const v = await redis(['GET', 'sevara:' + key]);
    if (v == null) return fallback;
    try { return JSON.parse(v); } catch { return fallback; }
  }
  try { return JSON.parse(fs.readFileSync(fileOf(key), 'utf8')); } catch { return fallback; }
}

export async function set(key, value) {
  if (usingRedis()) return redis(['SET', 'sevara:' + key, JSON.stringify(value)]);
  if (process.env.VERCEL) throw new StorageError(NO_DB);
  fs.mkdirSync(DATA, { recursive: true });
  const tmp = fileOf(key) + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, fileOf(key));
}

/** Guarda una imagen y devuelve la URL pública. */
export async function saveImage(id, mime, buf) {
  if (usingRedis()) {
    await redis(['SET', 'sevara:img:' + id, JSON.stringify({ t: mime, d: buf.toString('base64') })]);
    return '/api/img/' + id;
  }
  if (process.env.VERCEL) throw new StorageError(NO_DB);
  fs.mkdirSync(UPLOADS, { recursive: true });
  const ext = mime === 'image/jpeg' ? 'jpg' : mime.split('/')[1];
  fs.writeFileSync(path.join(UPLOADS, id + '.' + ext), buf);
  return '/uploads/' + id + '.' + ext;
}

export async function loadImage(id) {
  if (!usingRedis()) return null;
  const v = await redis(['GET', 'sevara:img:' + id]);
  if (!v) return null;
  try {
    const o = JSON.parse(v);
    return { mime: o.t, buf: Buffer.from(o.d, 'base64') };
  } catch { return null; }
}

export const UPLOADS_DIR = UPLOADS;
