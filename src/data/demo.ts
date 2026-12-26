// Vista previa sin servidor: las mismas reglas que la API, guardando en este navegador.
import SEMILLA from '../../shared/semilla.js';
import { crearServicio } from '../../shared/servicio.js';
import type { Api } from '../types';

const KEY = 'sevara_demo_v1';
type Tabla = Record<string, any[]>;
const base = () => {
  const products = structuredClone(SEMILLA.products) as any[];
  return { products, categories: SEMILLA.categories.map((c: any, i: number) => ({ ...c, position: i })), orders: [], inquiries: [], events: [] } as Tabla;
};
const mem = base();
// solo se guarda lo que cambió respecto de los datos iniciales
let cambios: { put: Record<string, Record<string, any>>; del: Record<string, string[]>; settings: Record<string, any>; cero?: boolean } = { put: {}, del: {}, settings: {} };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s?.put) cambios = s;
  // las versiones anteriores traían ventas inventadas: se descartan una sola vez
  if (!cambios.cero) { for (const t of ['orders', 'inquiries']) { delete cambios.put[t]; delete cambios.del[t]; } cambios.cero = true; localStorage.setItem(KEY, JSON.stringify(cambios)); }
  for (const [t, m] of Object.entries(cambios.put)) for (const o of Object.values(m)) poner(t, o);
  for (const [t, ids] of Object.entries(cambios.del)) mem[t] = mem[t].filter((x) => !ids.includes(x.id));
} catch { /* sin almacenamiento: queda en memoria */ }
function poner(t: string, o: any) { const i = mem[t].findIndex((x) => x.id === o.id); if (i >= 0) mem[t][i] = o; else mem[t].push(o); }
const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(cambios)); } catch { /* lleno o bloqueado */ } };

const db = {
  all: async (t: string) => structuredClone(mem[t]),
  get: async (t: string, id: string) => structuredClone(mem[t].find((x) => x.id === id)) || null,
  put: async (t: string, o: any) => { poner(t, o); (cambios.put[t] ||= {})[o.id] = o; cambios.del[t] = (cambios.del[t] || []).filter((x) => x !== o.id); guardar(); },
  del: async (t: string, id: string) => { mem[t] = mem[t].filter((x) => x.id !== id); (cambios.del[t] ||= []).push(id); delete cambios.put[t]?.[id]; guardar(); },
  insertOrder: async (o: any) => { const r = { ...o, number: 1 + Math.max(1000, ...mem.orders.map((x) => x.number)) }; await db.put('orders', r); return r; },
  countEvent: async () => {},
  events: async (desde: string) => mem.events.filter((e) => e.day >= desde),
  getSetting: async (k: string, f: any) => cambios.settings[k] ?? f,
  setSetting: async (k: string, v: any) => { cambios.settings[k] = v; guardar(); },
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(16).slice(2) + Date.now().toString(16));
const s: any = crearServicio(db as any, { uid: uid as any });
let sesion = false;

export const demo: Api = {
  site: () => s.sitio(), order: (b) => s.crearPedido(b), inquiry: (b) => s.consultar(b),
  track: () => {}, // acá no hay visitas reales que contar
  login: async (p) => { if (p !== 'sevara') throw new Error('Contraseña incorrecta.'); sesion = true; },
  logout: () => { sesion = false; }, logged: () => sesion,
  panel: () => s.panel(), metrics: (d) => s.metricas(d),
  saveProduct: (p, id) => s.guardarProducto(p, id), removeProduct: (id) => s.borrarProducto(id),
  saveCategories: (c) => s.guardarCategorias(c), updateOrder: (id, b) => s.actualizarPedido(id, b),
  readInquiry: (id, r) => s.leerConsulta(id, r), saveSettings: (x) => s.guardarAjustes(x),
  password: async () => { throw new Error('En la vista previa la contraseña no se puede cambiar.'); },
  upload: async (d) => d, samples: () => s.cargarEjemplos(),
  // los avisos necesitan un servidor: en la vista previa solo se muestra dónde se activan
  alerts: async () => ({ clave: '', equipos: [] }), alertsOn: async () => {}, alertsOff: async () => {}, alertsTest: async () => {},
};
