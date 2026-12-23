import { useSyncExternalStore } from 'react';
import { api, SessionError } from '../data';
import { setCurrency } from '../lib/format';
import { loadSite, marcarDuenio, toast } from '../store/shop';
import type { Panel } from '../types';

interface S { logged: boolean; data: Panel | null; error: string }
let s: S = { logged: api.logged(), data: null, error: '' };
const subs = new Set<() => void>();
const set = (p: Partial<S>) => { s = { ...s, ...p }; subs.forEach((f) => f()); };
export const usePanel = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => s);

export async function refresh() {
  try { const data = await api.panel(); setCurrency(data.settings.currency); set({ data, error: '' }); }
  catch (e) { if (e instanceof SessionError) set({ logged: false, data: null }); else set({ error: (e as Error).message }); }
}
export async function enter(password: string) { await api.login(password); marcarDuenio(); set({ logged: true }); await refresh(); }
export function leave() { api.logout(); set({ logged: false, data: null }); }

/** Corre un cambio, avisa el resultado y vuelve a leer los datos. Devuelve si salió bien. */
export async function run(job: () => Promise<unknown>, ok: string, publica = false): Promise<boolean> {
  try { await job(); await refresh(); if (publica) loadSite(); if (ok) toast(ok); return true; }
  catch (e) { if (e instanceof SessionError) set({ logged: false, data: null }); toast((e as Error).message); return false; }
}

/* ---------- preguntas de confirmación ---------- */
export interface Question { title: string; text?: string; yes: string; done: (v: boolean) => void }
let q: Question | null = null;
const qs = new Set<() => void>();
const setQ = (x: Question | null) => { q = x; qs.forEach((f) => f()); };
export const useQuestion = () => useSyncExternalStore((f) => (qs.add(f), () => qs.delete(f)), () => q);
export const ask = (title: string, yes: string, text?: string) => new Promise<boolean>((r) => setQ({ title, text, yes, done: (v) => { setQ(null); r(v); } }));

/** Baja un archivo. En la vista previa hay que pedirlo a través del visor. */
export async function download(filename: string, data: string) {
  const c = (window as any).claude;
  if (c?.use) {
    const d = await c.use('downloads').catch(() => null);
    if (d) { try { await d.save({ filename, data }); } catch { /* se canceló */ } return; }
    try { await navigator.clipboard.writeText(data); toast('Copiado. Pegalo en una planilla.'); } catch { toast('Acá no se puede descargar.'); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** CSV con punto y coma y BOM: Excel en español lo abre directo. */
export const csv = (rows: (string | number)[][]) => '\ufeff' + rows.map((r) => r.map((c) => { const t = String(c); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : /^[=+@-]/.test(t) && typeof c === 'string' ? "'" + t : t; }).join(';')).join('\r\n');
