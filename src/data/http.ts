import type { Api } from '../types';

const KEY = 'sevara_token';
const token = () => sessionStorage.getItem(KEY) || '';
export class SessionError extends Error {}

async function req<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const panel = url.startsWith('/panel');
  let r: Response;
  try {
    r = await fetch('/api' + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(panel && { Authorization: 'Bearer ' + token() }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw new Error('No hay conexión. Revisá internet y probá de nuevo.'); }
  const data = await r.json().catch(() => ({}));
  if (r.ok) return data as T;
  if (panel && r.status === 401) { sessionStorage.removeItem(KEY); throw new SessionError(data.error); }
  throw new Error(data.error || 'El servidor no respondió. Probá de nuevo en un minuto.');
}

export const http: Api = {
  site: () => req('/sitio'),
  order: (b) => req('/pedidos', 'POST', b),
  inquiry: (b) => req('/consultas', 'POST', b),
  track: (type, ref = '') => { req('/eventos', 'POST', { type, ref }).catch(() => {}); },
  login: async (password) => { sessionStorage.setItem(KEY, (await req<{ token: string }>('/login', 'POST', { password })).token); },
  logout: () => sessionStorage.removeItem(KEY),
  logged: () => !!token(),
  panel: () => req('/panel'),
  metrics: (d) => req('/panel/metricas?dias=' + d),
  saveProduct: (p, id) => req('/panel/productos' + (id ? '/' + encodeURIComponent(id) : ''), id ? 'PUT' : 'POST', p),
  removeProduct: (id) => req('/panel/productos/' + encodeURIComponent(id), 'DELETE'),
  saveCategories: (c) => req('/panel/categorias', 'PUT', c),
  updateOrder: (id, b) => req('/panel/pedidos/' + id, 'PUT', b),
  readInquiry: (id, read) => req('/panel/consultas/' + id, 'PUT', { read }),
  saveSettings: (s) => req('/panel/ajustes', 'PUT', s),
  password: (current, next) => req('/panel/clave', 'PUT', { current, next }),
  upload: async (dataUrl) => (await req<{ url: string }>('/panel/fotos', 'POST', { dataUrl })).url,
  samples: () => req('/panel/ejemplos', 'POST'),
  alerts: () => req('/panel/avisos'),
  alertsOn: (sub, nombre) => req('/panel/avisos', 'POST', { sub, nombre }),
  alertsOff: (fin) => req('/panel/avisos/baja', 'POST', { fin }),
  alertsTest: (fin) => req('/panel/avisos/prueba', 'POST', { fin }),
};
