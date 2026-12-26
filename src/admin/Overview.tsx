import { useEffect, useState } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import Photo from '../components/Photo';
import { date, int, money, pct } from '../lib/format';
import { href } from '../store/router';
import type { KpiKey, Metrics, Panel } from '../types';
import { Bars, Funnel, Moments, Spark, TimeChart, type Serie } from './Charts';
import { activar, useAvisos } from './avisos';
import { Esqueleto } from './Esqueleto';
import { run } from './store';

const KPIS: [KpiKey, string, (n: number) => string][] = [
  ['ventas', 'Ventas confirmadas', money], ['pedidos', 'Pedidos recibidos', int], ['visitas', 'Visitas', int],
  ['ganancia', 'Ganancia estimada', money], ['ticket', 'Compra promedio', (n) => money(Math.round(n))], ['conversion', 'Visitas que piden', (n) => pct(n, n ? 1 : 0)],
];
const delta = (v: number, p: number) => (p ? (v - p) / p : v ? 1 : 0);

/** El número sube hasta su valor cuando cambia el período. */
function Num({ v, fmt }: { v: number; fmt: (n: number) => string }) {
  const [n, setN] = useState(v);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(v); return; }
    const a = n, t0 = performance.now(); let id = 0;
    const f = (t: number) => { const k = Math.min(1, (t - t0) / 520), e = 1 - (1 - k) ** 3; setN(k < 1 ? (Number.isInteger(v) ? Math.round(a + (v - a) * e) : a + (v - a) * e) : v); if (k < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => { cancelAnimationFrame(id); setN(v); };
  }, [v]);
  return <>{fmt(n)}</>;
}

/** Lo que falta para que la tienda pueda vender. Desaparece cuando está todo. */
function Pendientes({ d }: { d: Panel }) {
  const falta = (p: Panel['products'][0]) => [!p.price && 'precio', !p.stock && 'stock', !p.images.length && 'foto'].filter(Boolean) as string[];
  const lista = (x: string[]) => (x.length > 1 ? x.slice(0, -1).join(', ') + ' y ' + x[x.length - 1] : x[0]);
  const ocultos = d.products.filter((p) => !p.active), listos = ocultos.filter((p) => !falta(p).length), faltan = ocultos.filter((p) => falta(p).length);
  const { estado, ocupado } = useAvisos(), sinAviso = estado === 'no' || estado === 'instalar';
  if (!d.products.length || (d.settings.whatsapp && !ocultos.length && !sinAviso)) return null;
  return (
    <section className="falta" aria-labelledby="h-falta">
      <h2 id="h-falta">{d.products.length === ocultos.length ? 'Para abrir la tienda' : 'Te queda pendiente'}</h2>
      <ul>
        {sinAviso && <li><span><b>Recibir un aviso por cada pedido</b><small>Una notificación en este equipo, aunque tengas la web cerrada.</small></span>{estado === 'instalar' ? <a className="b dark" href={href('admin', 'ajustes')}>Ver cómo</a> : <button className="b dark" disabled={ocupado} onClick={activar}>{ocupado ? 'Activando…' : 'Activar'}</button>}</li>}
        {!d.settings.whatsapp && <li><span><b>Cargar tu WhatsApp</b><small>Sin número, los pedidos llegan al panel pero nadie te puede escribir desde la web.</small></span><a className="b dark" href={href('admin', 'ajustes')}>Cargarlo</a></li>}
        {faltan.slice(0, 6).map((p) => <li key={p.id}><span><b>{p.name}</b><small>Oculto: le falta {lista(falta(p))}.</small></span><a className="b" href={href('admin', 'productos_' + p.id)}>Completar</a></li>)}
        {listos.slice(0, 6).map((p) => <li key={p.id}><span><b>{p.name}</b><small>Tiene todo, pero sigue oculto.</small></span><a className="b" href={href('admin', 'productos_' + p.id)}>Revisar y mostrar</a></li>)}
      </ul>
    </section>
  );
}

export default function Overview({ d }: { d: Panel }) {
  const [days, setDays] = useState(30), [m, setM] = useState<Metrics | null>(null), [k, setK] = useState<Serie>('ventas'), [err, setErr] = useState('');
  useEffect(() => { let on = true; api.metrics(days).then((x) => on && (setM(x), setErr(''))).catch((e) => on && setErr(e.message)); return () => { on = false; }; }, [days, d]);
  if (err) return <div className="box void"><h2>No se pudieron calcular las métricas</h2><p>{err}</p></div>;
  if (!m) return <Esqueleto />;
  const P = Object.fromEntries(d.products.map((p) => [p.id, p]));
  const dv = delta(m.kpi.ventas.v, m.kpi.ventas.prev), nuevos = d.orders.filter((o) => o.status === 'nuevo'), porEnviar = d.orders.filter((o) => o.status === 'confirmado'), sinLeer = d.inquiries.filter((c) => !c.read), bajo = m.stockBajo.map((id) => P[id]).filter(Boolean);
  const titulo = !m.kpi.ventas.v ? m.kpi.pedidos.v ? 'Todavía no confirmaste ningún pedido de este período' : 'Todavía no hay ventas en este período' : `Vendiste ${money(m.kpi.ventas.v)}${m.kpi.ventas.prev ? `, ${Math.abs(Math.round(dv * 100))} % ${dv >= 0 ? 'más' : 'menos'} que en los ${days} días anteriores` : ` en los últimos ${days} días`}`;
  const hoy = m.serie[m.serie.length - 1], cu = (n: number, a: string, b: string) => `${int(n)} ${n === 1 ? a : b}`;
  const thumb = (id: string) => <span className="thumb"><Photo src={P[id]?.images[0]} /></span>;

  return (
    <>
      <header className="page-h">
        <div><h1>{titulo}</h1><p className="hoy"><i aria-hidden="true" />Hoy: {cu(hoy.pedidos, 'pedido', 'pedidos')}, {cu(hoy.visitas, 'visita', 'visitas')}{hoy.ventas > 0 && `, ${money(hoy.ventas)} vendidos`}</p></div>
        <div className="seg" role="group" aria-label="Período">{[7, 30, 90].map((n) => <button key={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} días</button>)}</div>
      </header>
      {!d.products.length && <div className="first"><p>Todavía no hay productos cargados.</p><div className="acts"><a className="b dark" href={href('admin', 'productos_nuevo')}>Cargar el primero</a><button className="b" onClick={() => run(() => api.samples(), 'Productos de ejemplo cargados', true)}>Usar los de ejemplo</button></div></div>}
      <Pendientes d={d} />
      <div className="g">
        <section className="box s8 kchart" aria-label="Evolución">
          <div className="kpis">
            {KPIS.map(([key, t, fmt]) => {
              const { v, prev } = m.kpi[key], x = delta(v, prev), serie = key === 'ventas' || key === 'pedidos' || key === 'visitas';
              const inner = <><span>{t}</span><strong><Num v={v} fmt={fmt} /></strong><small className={!prev ? 'none' : x < -0.005 ? 'down' : 'up'}>{prev ? <><Icon name={x < -0.005 ? 'down' : 'up'} size={14} />{Math.abs(Math.round(x * 100))} %<em> antes {fmt(prev)}</em></> : 'Sin datos anteriores'}</small>{serie && <Spark v={m.serie.map((s) => s[key as Serie])} />}</>;
              return serie ? <button key={key} aria-pressed={k === key} onClick={() => setK(key as Serie)}>{inner}</button> : <div key={key}>{inner}</div>;
            })}
          </div>
          <p className="legend"><span><i className="l1" />Últimos {days} días</span><span><i className="l2" />{days} días anteriores</span></p>
          <TimeChart m={m} k={k} />
        </section>

        <section className="box s4 todo" aria-labelledby="h-todo">
          <h2 id="h-todo">Para atender</h2>
          <ul>
            <li><a href={href('admin', 'pedidos')}><b>{nuevos.length}</b><span>{nuevos.length === 1 ? 'pedido sin confirmar' : 'pedidos sin confirmar'}{nuevos.length > 0 && <small>Suman {money(nuevos.reduce((a, o) => a + o.total, 0))}</small>}</span><Icon name="right" size={18} /></a></li>
            <li><a href={href('admin', 'pedidos')}><b>{porEnviar.length}</b><span>{porEnviar.length === 1 ? 'confirmado para enviar' : 'confirmados para enviar'}{porEnviar.length > 0 && <small>El más viejo es del {date(porEnviar[porEnviar.length - 1].createdAt)}</small>}</span><Icon name="right" size={18} /></a></li>
            <li><a href={href('admin', 'consultas')}><b>{sinLeer.length}</b><span>{sinLeer.length === 1 ? 'consulta sin leer' : 'consultas sin leer'}{sinLeer[0] && <small>La última es de {sinLeer[0].name}</small>}</span><Icon name="right" size={18} /></a></li>
          </ul>
          <h3>Poco stock</h3>
          {bajo.length ? <ul className="low">{bajo.slice(0, 5).map((p) => <li key={p.id}><a href={href('admin', 'productos_' + p.id)}>{thumb(p.id)}<span>{p.name}</span><b className={p.stock ? '' : 'zero'}>{p.stock ? `Quedan ${p.stock}` : 'Agotado'}</b></a></li>)}</ul> : <p className="mut">{d.products.length ? 'Todo tiene más de 5 unidades.' : 'Sin productos cargados.'}</p>}
        </section>

        <section className="box s8" aria-labelledby="h-top"><h2 id="h-top">Lo que más vendiste</h2>
          {m.top.length ? <table className="tb rank"><thead><tr><th>Producto</th><th className="r hide">Unidades</th><th className="r hide">Ganancia</th><th className="r">Ventas</th></tr></thead>
            <tbody>{m.top.slice(0, 6).map((t) => <tr key={t.id}><td><a href={P[t.id] ? href('admin', 'productos_' + t.id) : undefined}>{thumb(t.id)}<span>{t.name}<small className="solo-m">{int(t.unidades)} {t.unidades === 1 ? 'unidad' : 'unidades'}</small></span></a></td><td className="r hide">{int(t.unidades)}</td><td className="r hide">{money(t.ganancia)}</td><td className="r"><strong>{money(t.ventas)}</strong><i style={{ width: (t.ventas / m.top[0].ventas) * 100 + '%' }} /></td></tr>)}</tbody></table> : <p className="mut">Cuando confirmes pedidos, acá vas a ver el ranking.</p>}
        </section>
        <section className="box s4" aria-labelledby="h-fun"><h2 id="h-fun">Del ingreso al pedido</h2><Funnel steps={m.embudo} /></section>

        <section className="box s4" aria-labelledby="h-cat"><h2 id="h-cat">Ventas por categoría</h2><Bars fmt={money} rows={m.categorias.map((c) => ({ id: c.id, name: c.name, v: c.ventas, note: m.kpi.ventas.v ? Math.round((c.ventas / m.kpi.ventas.v) * 100) + ' %' : '' }))} /></section>
        <section className="box s8" aria-labelledby="h-mom"><h2 id="h-mom">Cuándo te compran</h2><Moments m={m.momentos} /></section>

        <section className="box s4" aria-labelledby="h-mir"><h2 id="h-mir">Muy mirados, poco pedidos</h2><p className="mut">{m.mirados.length ? 'Revisá el precio, las fotos o el stock de estos.' : 'Cuando entren visitas, acá vas a ver qué miran y no piden.'}</p>
          <ul className="low">{m.mirados.map((x) => <li key={x.id}><a href={href('admin', 'productos_' + x.id)}>{thumb(x.id)}<span>{P[x.id].name}</span><b>{int(x.vistas)} vistas<small>{x.unidades} {x.unidades === 1 ? 'vendido' : 'vendidos'}</small></b></a></li>)}</ul></section>
        <section className="box s4" aria-labelledby="h-bus"><h2 id="h-bus">Qué buscan</h2>
          {m.busquedas.length ? <ul className="terms">{m.busquedas.map((b) => <li key={b.q}><span>{b.q}</span>{b.vacias / b.n > 0.5 && <em>No lo tenés</em>}<b>{b.n}</b></li>)}</ul> : <p className="mut">Todavía nadie usó el buscador.</p>}</section>
        <section className="box s4" aria-labelledby="h-ciu"><h2 id="h-ciu">De dónde piden</h2>{m.ciudades.length ? <Bars fmt={int} rows={m.ciudades.map((c) => ({ id: c.name, name: c.name, v: c.n }))} /> : <p className="mut">Sin pedidos en este período.</p>}</section>
      </div>
    </>
  );
}
