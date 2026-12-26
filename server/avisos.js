// Notificaciones al celular del dueño (Web Push). Las claves se generan solas la primera vez y quedan en la base.
import { generateVAPIDKeys, sendNotification } from 'web-push';
import { store } from './store.js';
import { DatoInvalido } from '../shared/servicio.js';

const LLAVE = 'avisos', MAX_EQUIPOS = 10;
const leer = async () => (await store.getSetting(LLAVE, null)) || { claves: null, equipos: [] };
const guardar = (a) => store.setSetting(LLAVE, a);
/** Quién manda el aviso: lo piden los servicios de Apple, Google y Mozilla. */
const sitio = () => process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : 'https://sevaraintlshop.vercel.app');

/** La clave pública para suscribirse y los equipos que ya reciben avisos. */
export async function estado() {
  const a = await leer();
  if (!a.claves) { a.claves = generateVAPIDKeys(); await guardar(a); }
  return { clave: a.claves.publicKey, equipos: a.equipos.map(({ nombre, alta, sub }) => ({ nombre, alta, fin: sub.endpoint })) };
}

export async function alta(b) {
  const s = b?.sub, ok = (v) => typeof v === 'string' && /^[\w-]{16,200}={0,2}$/.test(v);
  if (!/^https:\/\/[^\s]{10,1000}$/.test(s?.endpoint || '') || !ok(s?.keys?.p256dh) || !ok(s?.keys?.auth)) throw new DatoInvalido('Este navegador no pudo activar los avisos.');
  const a = await leer();
  if (!a.claves) throw new DatoInvalido('Volvé a cargar la página y probá de nuevo.');
  const nuevo = { nombre: String(b.nombre || 'Otro equipo').trim().slice(0, 60), alta: Date.now(), sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } } };
  a.equipos = [...a.equipos.filter((e) => e.sub.endpoint !== s.endpoint), nuevo].slice(-MAX_EQUIPOS);
  await guardar(a);
  return { ok: true };
}

export async function baja(fines) {
  const a = await leer(), quedan = a.equipos.filter((e) => !fines.includes(e.sub.endpoint));
  if (quedan.length !== a.equipos.length) await guardar({ ...a, equipos: quedan });
  return { ok: true };
}

/** Manda un aviso a todos los equipos, o a uno solo. Devuelve a cuántos llegó y olvida los que ya no existen. */
export async function mandar(aviso, solo) {
  const { claves, equipos } = await leer(), lista = equipos.filter((e) => !solo || e.sub.endpoint === solo);
  if (!claves || !lista.length) return 0;
  const vencidos = [];
  const r = await Promise.all(lista.map(async ({ sub, nombre }) => {
    try {
      await sendNotification(sub, JSON.stringify(aviso), { vapidDetails: { subject: sitio(), ...claves }, TTL: 86400, urgency: 'high', timeout: 4000 });
      return true;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) vencidos.push(sub.endpoint);
      else console.error(`El aviso no llegó a ${nombre}:`, e.statusCode || e.message);
      return false;
    }
  }));
  if (vencidos.length) await baja(vencidos);
  return r.filter(Boolean).length;
}

export async function probar(fin) {
  const n = await mandar({ titulo: 'Los avisos funcionan', texto: 'Así te va a llegar cada pedido nuevo.', url: '/admin', tag: 'prueba' }, String(fin || ''));
  if (!n) throw new DatoInvalido('La prueba no se pudo entregar. Desactivá los avisos en este equipo y volvé a activarlos.', 502);
  return { ok: true };
}

/** Pedido nuevo: cuánto es, de quién y qué lleva. */
export async function pedidoNuevo(o) {
  const { currency } = await store.getSetting('site', {}), [uno, ...resto] = o.items, n = resto.reduce((a, i) => a + i.qty, 0);
  const total = (currency === 'ARS' ? '$ ' : 'US$ ') + new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(o.total);
  await mandar({
    titulo: `Pedido nuevo: ${total}`,
    texto: `${o.name}${o.city ? ', de ' + o.city : ''}: ${uno.qty > 1 ? uno.qty + ' × ' : ''}${uno.name}${n ? ` y ${n} ${n === 1 ? 'producto' : 'productos'} más` : ''}`,
    url: '/admin/pedidos_' + o.number, tag: 'pedido-' + o.number,
  });
}
