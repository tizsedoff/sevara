// Cálculo de métricas del panel. Función pura: la usan la API y la vista previa.
const DIA = 86400000;
const HUSO = -3 * 3600000; // Argentina, sin horario de verano

export const VENDIDOS = ['confirmado', 'enviado', 'entregado'];
export const claveDia = (t) => new Date(t + HUSO).toISOString().slice(0, 10);
export const horaDe = (t) => new Date(t + HUSO).getUTCHours();
const diaSemana = (t) => (new Date(t + HUSO).getUTCDay() + 6) % 7; // 0 = lunes

const suma = (l, f) => l.reduce((a, x) => a + f(x), 0);
const ganancia = (o) => suma(o.items, (i) => (i.price - (i.cost || 0)) * i.qty);

function resumen(orders, events) {
  const ok = orders.filter((o) => VENDIDOS.includes(o.status));
  const n = (tipo) => suma(events.filter((e) => e.type === tipo), (e) => e.n);
  const ventas = suma(ok, (o) => o.total);
  const visitas = n('visita');
  return {
    ventas,
    ganancia: suma(ok, ganancia),
    pedidos: orders.length,
    ticket: ok.length ? ventas / ok.length : 0,
    visitas,
    conversion: visitas ? orders.length / visitas : 0,
  };
}

/**
 * events: contadores { day: 'AAAA-MM-DD', hour, type, ref, n }.
 * Devuelve el período pedido (últimos `days` días, incluido hoy) y el anterior para comparar.
 */
export function calcularMetricas({ products, categories, orders, events, days = 30, now = Date.now() }) {
  const hoy = Date.parse(claveDia(now) + 'T00:00:00Z') - HUSO;
  const desde = hoy - (days - 1) * DIA;
  const antes = desde - days * DIA;
  const kDesde = claveDia(desde), kAntes = claveDia(antes);

  const act = orders.filter((o) => o.createdAt >= desde);
  const ant = orders.filter((o) => o.createdAt >= antes && o.createdAt < desde);
  const evA = events.filter((e) => e.day >= kDesde);
  const evP = events.filter((e) => e.day >= kAntes && e.day < kDesde);

  const a = resumen(act, evA), p = resumen(ant, evP);
  const kpi = Object.fromEntries(Object.keys(a).map((k) => [k, { v: a[k], prev: p[k] }]));

  // serie diaria, con el mismo día del período anterior al lado
  const porDia = {};
  for (const o of [...act, ...ant]) {
    const d = (porDia[claveDia(o.createdAt)] ||= { ventas: 0, pedidos: 0 });
    d.pedidos++;
    if (VENDIDOS.includes(o.status)) d.ventas += o.total;
  }
  const visDia = {};
  for (const e of [...evA, ...evP]) if (e.type === 'visita') visDia[e.day] = (visDia[e.day] || 0) + e.n;
  const serie = Array.from({ length: days }, (_, i) => {
    const k = claveDia(desde + i * DIA), kp = claveDia(antes + i * DIA);
    const x = porDia[k] || { ventas: 0, pedidos: 0 }, y = porDia[kp] || { ventas: 0, pedidos: 0 };
    return {
      day: k, ventas: x.ventas, pedidos: x.pedidos, visitas: visDia[k] || 0,
      prev: { day: kp, ventas: y.ventas, pedidos: y.pedidos, visitas: visDia[kp] || 0 },
    };
  });

  // productos y categorías
  const byId = Object.fromEntries(products.map((x) => [x.id, x]));
  const prod = {}, cat = {};
  for (const o of act.filter((x) => VENDIDOS.includes(x.status)))
    for (const it of o.items) {
      const r = (prod[it.id] ||= { id: it.id, name: it.name, unidades: 0, ventas: 0, ganancia: 0 });
      r.unidades += it.qty; r.ventas += it.qty * it.price; r.ganancia += it.qty * (it.price - (it.cost || 0));
      const c = byId[it.id]?.category || 'otros';
      cat[c] = (cat[c] || 0) + it.qty * it.price;
    }
  const vistas = {};
  const busq = {};
  for (const e of evA) {
    if (e.type === 'ficha') vistas[e.ref] = (vistas[e.ref] || 0) + e.n;
    if (e.type === 'busqueda' || e.type === 'sin-resultado') {
      const b = (busq[e.ref] ||= { q: e.ref, n: 0, vacias: 0 });
      b.n += e.n; if (e.type === 'sin-resultado') b.vacias += e.n;
    }
  }
  const cuenta = (t) => suma(evA.filter((e) => e.type === t), (e) => e.n);

  // en qué momento llegan los pedidos: 7 días por 8 franjas de 3 horas
  const momentos = Array.from({ length: 7 }, () => Array(8).fill(0));
  for (const o of act) momentos[diaSemana(o.createdAt)][Math.floor(horaDe(o.createdAt) / 3)]++;

  const estados = {};
  for (const o of act) estados[o.status] = (estados[o.status] || 0) + 1;
  const ciudades = {};
  for (const o of act) if (o.city) ciudades[o.city] = (ciudades[o.city] || 0) + 1;

  return {
    days, desde: kDesde, hasta: claveDia(now), kpi, serie,
    embudo: [
      ['Entraron a la web', a.visitas],
      ['Abrieron un producto', cuenta('interes')],
      ['Sumaron algo al pedido', cuenta('carrito')],
      ['Enviaron el pedido', act.length],
      ['Lo confirmaste', act.filter((o) => VENDIDOS.includes(o.status)).length],
    ],
    categorias: categories.map((c) => ({ id: c.id, name: c.name, ventas: cat[c.id] || 0 })).sort((x, y) => y.ventas - x.ventas),
    top: Object.values(prod).sort((x, y) => y.ventas - x.ventas).slice(0, 8).map((r) => ({ ...r, vistas: vistas[r.id] || 0 })),
    mirados: Object.entries(vistas)
      .filter(([id]) => byId[id])
      .map(([id, v]) => ({ id, vistas: v, unidades: prod[id]?.unidades || 0 }))
      .sort((x, y) => (y.vistas / (y.unidades + 1)) - (x.vistas / (x.unidades + 1))).slice(0, 5),
    busquedas: Object.values(busq).sort((x, y) => y.n - x.n).slice(0, 8),
    momentos, estados,
    ciudades: Object.entries(ciudades).map(([name, n]) => ({ name, n })).sort((x, y) => y.n - x.n).slice(0, 6),
    stockBajo: products.filter((x) => x.active && x.stock <= 5).sort((x, y) => x.stock - y.stock).map((x) => x.id),
  };
}
