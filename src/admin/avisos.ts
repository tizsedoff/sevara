import { useEffect, useSyncExternalStore } from 'react';
import { api, DEMO } from '../data';
import { toast } from '../store/shop';

/*
 * Avisos de pedidos en este equipo.
 *   si          ya los recibe
 *   no          se pueden activar
 *   instalar    iPhone: primero hay que agregar el panel a la pantalla de inicio
 *   bloqueado   la persona los rechazó en el navegador
 *   nada        el navegador no los soporta
 */
export type Aviso = 'mirando' | 'si' | 'no' | 'instalar' | 'bloqueado' | 'nada';
interface S { estado: Aviso; equipos: { nombre: string; fin: string }[]; ocupado: boolean }
let s: S = { estado: 'mirando', equipos: [], ocupado: false };
const subs = new Set<() => void>();
const set = (p: Partial<S>) => { s = { ...s, ...p }; subs.forEach((f) => f()); };

const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const instalada = () => matchMedia('(display-mode: standalone)').matches;
const sirve = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const suscripcion = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription() ?? null;
const bytes = (b: string) => Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const nombre = () => {
  const u = navigator.userAgent, equipo = /iPhone/.test(u) ? 'iPhone' : esIOS() ? 'iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'este equipo';
  const nav = /Edg\//.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Chrome|CriOS/.test(u) ? 'Chrome' : 'Safari';
  return /iPhone|iPad/.test(equipo) ? equipo : `${nav} en ${equipo}`;
};

async function mirar() {
  if (DEMO) return set({ estado: 'no' });
  if (!sirve()) return set({ estado: esIOS() && !instalada() ? 'instalar' : 'nada' });
  if (Notification.permission === 'denied') return set({ estado: 'bloqueado' });
  try {
    const [mia, { equipos }] = await Promise.all([suscripcion(), api.alerts()]);
    set({ equipos, estado: mia && equipos.some((e) => e.fin === mia.endpoint) ? 'si' : 'no' });
  } catch { set({ estado: 'no' }); }
}
const correr = async (f: () => Promise<string>) => {
  set({ ocupado: true });
  try { const ok = await f(); if (ok) toast(ok); } catch (e) { toast((e as Error).message); }
  await mirar(); set({ ocupado: false });
};

export const activar = () => correr(async () => {
  if (DEMO) return 'Se activa en tu web publicada; en esta vista previa no se puede.';
  // el permiso se pide primero: el navegador exige que sea justo después del toque
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Sin tu permiso no podemos avisarte. Aceptá las notificaciones y probá de nuevo.');
  const { clave } = await api.alerts();
  await navigator.serviceWorker.register('/sw.js');
  const r = await navigator.serviceWorker.ready;
  await (await r.pushManager.getSubscription())?.unsubscribe();
  const sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(clave) }).catch(() => { throw new Error('Este navegador no pudo activar los avisos. Probá con Chrome, Edge o Firefox.'); });
  await api.alertsOn(sub.toJSON(), nombre());
  await api.alertsTest(sub.endpoint);
  return 'Listo. Te mandamos una prueba.';
});
export const probar = () => correr(async () => { const x = await suscripcion(); if (x) await api.alertsTest(x.endpoint); return 'Te mandamos una prueba.'; });
export const desactivar = () => correr(async () => { const x = await suscripcion(); if (x) { await api.alertsOff(x.endpoint); await x.unsubscribe(); } return 'Este equipo ya no recibe avisos.'; });

export function useAvisos() {
  useEffect(() => { if (s.estado === 'mirando') mirar(); }, []);
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => s);
}
