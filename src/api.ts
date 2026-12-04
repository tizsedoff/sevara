import type { Product } from './types';

const TOKEN_KEY = 'sevara_token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY) || '';
export const setToken = (t: string) =>
  t ? sessionStorage.setItem(TOKEN_KEY, t) : sessionStorage.removeItem(TOKEN_KEY);

async function req<T>(url: string, opt: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = 'Bearer ' + getToken();
  const r = await fetch(url, { ...opt, headers });
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw new Error(e.error || 'Algo salió mal');
  }
  return r.json();
}

export const api = {
  products: () => req<Product[]>('/api/products'),
  adminProducts: () => req<Product[]>('/api/admin/products', {}, true),
  login: (password: string) =>
    req<{ token: string }>('/api/login', { method: 'POST', body: JSON.stringify({ password }) }),
  save: (p: Product) =>
    p.id
      ? req<Product>('/api/products/' + p.id, { method: 'PUT', body: JSON.stringify(p) }, true)
      : req<Product>('/api/products', { method: 'POST', body: JSON.stringify(p) }, true),
  remove: (id: string) => req<{ ok: true }>('/api/products/' + id, { method: 'DELETE' }, true),
  upload: (dataUrl: string) =>
    req<{ url: string }>('/api/upload', { method: 'POST', body: JSON.stringify({ dataUrl }) }, true),
};
