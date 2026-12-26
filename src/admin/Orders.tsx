import { useEffect, useMemo, useState } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import Photo from '../components/Photo';
import { ago, dateTime, int, money, norm, wa } from '../lib/format';
import { useDialog } from '../lib/hooks';
import { go, href } from '../store/router';
import type { Order, Panel, Status } from '../types';
import Board from './Board';
import { ask, csv, download, run } from './store';

export const ESTADO: Record<Status, string> = { nuevo: 'Sin confirmar', confirmado: 'Confirmado', enviado: 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado' };
const SIGUE: Partial<Record<Status, [Status, string]>> = { nuevo: ['confirmado', 'Confirmar pedido'], confirmado: ['enviado', 'Marcar como enviado'], enviado: ['entregado', 'Marcar como entregado'] };
const PAG = 25, ETAPAS: Status[] = ['nuevo', 'confirmado', 'enviado', 'entregado'];
const vistaGuardada = () => { try { return localStorage.getItem('sevara_pedidos') === 'tablero'; } catch { return false; } };

const mover = (o: Order, status: Status) => run(() => api.updateOrder(o.id, { status }), `Pedido ${o.number}: ${ESTADO[status].toLowerCase()}`, true);

function Detail({ o, d }: { o: Order; d: Panel }) {
  const close = () => go(href('admin', 'pedidos'));
  const ref = useDialog(true, close);
  const [note, setNote] = useState(o.adminNote), [busy, setBusy] = useState(false);
  useEffect(() => setNote(o.adminNote), [o.id]);
  const P = Object.fromEntries(d.products.map((p) => [p.id, p])), next = SIGUE[o.status];
  const act = async (s: Status) => { setBusy(true); await mover(o, s); setBusy(false); };
  const falta = o.status === 'nuevo' ? o.items.filter((i) => (P[i.id]?.stock ?? 0) < i.qty) : [];
  const gan = o.items.reduce((a, i) => a + (i.price - i.cost) * i.qty, 0);
  const msg = `Hola ${o.name.split(' ')[0]}, te escribimos por tu pedido N.º ${o.number} de ${d.settings.storeName}.`;
  return (
    <div className="side"><button className="veil" onClick={close} aria-label="Cerrar" tabIndex={-1} />
      <div role="dialog" aria-modal="true" aria-label={'Pedido ' + o.number} ref={ref} tabIndex={-1}>
        <header><div><h2>Pedido {o.number}</h2><p>{dateTime(o.createdAt)}</p></div><span className={'st ' + o.status}>{ESTADO[o.status]}</span><button className="ico" onClick={close} aria-label="Cerrar"><Icon name="close" /></button></header>
        {o.status !== 'cancelado' && <ol className="etapas" aria-label="Avance">{ETAPAS.map((e, k) => <li key={e} className={k <= ETAPAS.indexOf(o.status) ? 'ya' : ''} aria-current={e === o.status ? 'step' : undefined}>{ESTADO[e]}</li>)}</ol>}
        <div className="side-b">
          <section><h3>{o.name}</h3><p>{o.phone}{o.city && `, ${o.city}`}</p>{o.note && <p className="quote">{o.note}</p>}<a className="b" href={wa(o.phone, msg)} target="_blank" rel="noopener"><Icon name="chat" size={18} />Escribirle por WhatsApp</a></section>
          <ul className="its">{o.items.map((i, k) => <li key={k}><span className="thumb"><Photo src={P[i.id]?.images[0]} /></span><span>{i.name}<small>{[i.sku, i.color].filter(Boolean).join(', ')}</small></span><span className="r">{i.qty} × {money(i.price)}<strong>{money(i.qty * i.price)}</strong></span></li>)}</ul>
          <p className="tot"><span>Total<small>Ganancia estimada: {money(gan)}</small></span><strong>{money(o.total)}</strong></p>
          {falta.length > 0 && <p className="warn"><Icon name="alert" size={20} />No alcanza el stock de {falta.map((i) => i.name).join(' y ')}.</p>}
          <label htmlFor="o-note">Nota interna<textarea id="o-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Solo la ves vos" /></label>
          {note !== o.adminNote && <button className="b" onClick={() => run(() => api.updateOrder(o.id, { adminNote: note }), 'Nota guardada')}>Guardar nota</button>}
        </div>
        <footer>
          {next && <button className="b dark" disabled={busy} onClick={() => act(next[0])}>{next[1]}</button>}
          {o.status !== 'cancelado' && o.status !== 'entregado' && <button className="b" disabled={busy} onClick={async () => { if (await ask(`¿Cancelar el pedido ${o.number}?`, 'Cancelar pedido', o.status === 'nuevo' ? 'Podés volver a abrirlo después.' : 'Los productos vuelven al stock.')) act('cancelado'); }}>Cancelar pedido</button>}
          {o.status === 'cancelado' && <button className="b" disabled={busy} onClick={() => act('nuevo')}>Volver a abrir</button>}
        </footer>
      </div>
    </div>
  );
}

export default function Orders({ d, open }: { d: Panel; open: string }) {
  const [st, setSt] = useState<Status | ''>(''), [q, setQ] = useState(''), [n, setN] = useState(PAG), [tab, setTab] = useState(vistaGuardada);
  const ver = (t: boolean) => { setTab(t); setSt(''); try { localStorage.setItem('sevara_pedidos', t ? 'tablero' : 'lista'); } catch { /* sigue igual */ } };
  const cuenta = useMemo(() => d.orders.reduce((a, o) => ({ ...a, [o.status]: (a[o.status] || 0) + 1 }), {} as Record<string, number>), [d]);
  const w = norm(q).trim();
  const list = d.orders.filter((o) => (!st || o.status === st) && (!w || norm([o.number, o.name, o.phone, o.city, ...o.items.map((i) => i.name)].join(' ')).includes(w)));
  useEffect(() => setN(PAG), [st, q]);
  const o = d.orders.find((x) => String(x.number) === open);
  const exportar = () => download('pedidos-sevara.csv', csv([['Pedido', 'Fecha', 'Estado', 'Cliente', 'Teléfono', 'Ciudad', 'Productos', 'Total', 'Nota'], ...list.map((x) => [x.number, new Date(x.createdAt).toLocaleString('es-AR'), ESTADO[x.status], x.name, x.phone, x.city, x.items.map((i) => `${i.qty} x ${i.name}${i.color ? ' (' + i.color + ')' : ''}`).join(' | '), x.total, x.note])]));
  return (
    <>
      <header className="page-h"><h1>Pedidos</h1><div className="acts"><div className="seg" role="group" aria-label="Vista"><button aria-pressed={!tab} onClick={() => ver(false)}>Lista</button><button aria-pressed={tab} onClick={() => ver(true)}>Tablero</button></div><button className="b" onClick={exportar} disabled={!list.length}><Icon name="download" size={18} />Bajar planilla</button></div></header>
      <div className="box flush">
        <div className="bar">
          {tab ? <p className="mut">{matchMedia('(pointer: coarse)').matches ? 'Tocá la flecha de un pedido para pasarlo a la etapa siguiente.' : 'Arrastrá un pedido para cambiarlo de etapa.'}</p> : <div className="tabs" role="group" aria-label="Estado"><button aria-pressed={!st} onClick={() => setSt('')}>Todos<small>{int(d.orders.length)}</small></button>{(Object.keys(ESTADO) as Status[]).map((k) => <button key={k} aria-pressed={st === k} onClick={() => setSt(k)}>{ESTADO[k]}<small>{int(cuenta[k] || 0)}</small></button>)}</div>}
          <label className="find"><Icon name="search" size={20} /><input id="o-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Número, cliente o producto" aria-label="Buscar pedidos" /></label>
        </div>
        {!list.length ? <p className="void">{d.orders.length ? 'Ningún pedido coincide con lo que buscás.' : 'Cuando alguien haga un pedido en la web, aparece acá.'}</p> : tab ? <Board list={list} mover={mover} /> : (
          <table className="tb ords"><thead><tr><th>Pedido</th><th>Cliente</th><th>Productos</th><th className="r">Total</th><th>Estado</th></tr></thead>
            <tbody>{list.slice(0, n).map((x) => (
              <tr key={x.id} onClick={(e) => { if (!(e.target as Element).closest('a,button,select')) go(href('admin', 'pedidos_' + x.number)); }}>
                <td data-l="Pedido"><a href={href('admin', 'pedidos_' + x.number)}><strong>{x.number}</strong></a><small>{ago(x.createdAt)}</small></td>
                <td data-l="Cliente">{x.name}<small>{x.city}</small></td>
                <td data-l="Productos" className="its-c">{x.items.map((i) => (i.qty > 1 ? i.qty + ' × ' : '') + i.name).join(', ')}</td>
                <td data-l="Total" className="r"><strong>{money(x.total)}</strong></td>
                <td data-l="Estado"><span className={'st ' + x.status}>{ESTADO[x.status]}</span>{SIGUE[x.status] && x.status === 'nuevo' && <button className="quick" onClick={() => mover(x, 'confirmado')}>Confirmar</button>}</td>
              </tr>))}</tbody></table>)}
        {!tab && list.length > n && <button className="b more-r" onClick={() => setN(n + PAG)}>Ver {Math.min(PAG, list.length - n)} más de {int(list.length - n)}</button>}
      </div>
      {o && <Detail o={o} d={d} />}
    </>
  );
}
