import type { Category, Product, Settings } from './types';

const TOKEN_KEY = 'sevara_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY) || '';
export const setToken = (t: string) =>
  t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY);

export class AuthError extends Error {}

async function req<T>(url: string, opt: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = 'Bearer ' + getToken();
  const r = await fetch(url, { ...opt, headers });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    if (auth && r.status === 401) throw new AuthError(e.error || 'Sesión vencida.');
    throw new Error(e.error || 'Algo salió mal. Probá de nuevo.');
  }
  return r.json();
}
const body = (d: unknown) => JSON.stringify(d);

export const api = {
  settings: () => req<Settings>('/api/settings'),
  categories: () => req<Category[]>('/api/categories'),
  products: () => req<Product[]>('/api/products'),
  product: (id: string) => req<Product>('/api/products/' + id),

  login: (password: string) => req<{ token: string }>('/api/login', { method: 'POST', body: body({ password }) }),
  changePassword: (current: string, next: string) =>
    req<{ ok: true }>('/api/password', { method: 'POST', body: body({ current, next }) }, true),

  adminProducts: () => req<Product[]>('/api/admin/products', {}, true),
  saveProduct: (p: Partial<Product> & { id?: string }) =>
    p.id
      ? req<Product>('/api/products/' + p.id, { method: 'PUT', body: body(p) }, true)
      : req<Product>('/api/products', { method: 'POST', body: body(p) }, true),
  removeProduct: (id: string) => req<{ ok: true }>('/api/products/' + id, { method: 'DELETE' }, true),
  upload: (dataUrl: string) => req<{ url: string }>('/api/upload', { method: 'POST', body: body({ dataUrl }) }, true),

  addCategory: (name: string) => req<Category[]>('/api/categories', { method: 'POST', body: body({ name }) }, true),
  renameCategory: (id: string, name: string) =>
    req<Category[]>('/api/categories/' + id, { method: 'PUT', body: body({ name }) }, true),
  reorderCategories: (ids: string[]) =>
    req<Category[]>('/api/categories/reorder', { method: 'POST', body: body({ ids }) }, true),
  removeCategory: (id: string, moveTo?: string) =>
    req<{ ok: true }>(`/api/categories/${id}${moveTo ? '?moveTo=' + moveTo : ''}`, { method: 'DELETE' }, true),

  saveSettings: (s: Settings) => req<Settings>('/api/settings', { method: 'PUT', body: body(s) }, true),
};

/** Lee una imagen y la reduce antes de subirla. */
export async function prepareImage(file: File): Promise<string> {
  const url = await new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error('No se pudo leer la imagen.'));
    r.readAsDataURL(file);
  });
  if (file.type === 'image/gif') return url;
  const img = await new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Ese archivo no es una imagen válida.'));
    i.src = url;
  });
  // Reduce tamaño y calidad hasta que pese menos de ~1,8 MB
  for (const max of [1600, 1200, 900]) {
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.82, 0.7, 0.58]) {
      const out = c.toDataURL('image/jpeg', q);
      if (out.length * 0.75 < 1800 * 1024) return out;
    }
  }
  throw new Error('No se pudo reducir la imagen. Probá con otra.');
}
