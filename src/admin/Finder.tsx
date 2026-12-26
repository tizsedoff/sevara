import { useEffect, useMemo, useState } from 'react';
import Icon, { type IconName } from '../components/Icon';
import Photo from '../components/Photo';
import { money, norm } from '../lib/format';
import { useDialog } from '../lib/hooks';
import { go, href } from '../store/router';
import type { Panel } from '../types';

interface R { k: string; t: string; s?: string; i?: IconName; f?: string; a: () => void }
/** Buscador general (Ctrl o Cmd + K): secciones, pedidos, productos y acciones desde un solo lugar. */
export default function Finder({ d, open, close, extra }: { d: Panel; open: boolean; close: () => void; extra: R[] }) {
  const [q, setQ] = useState(''), [n, setN] = useState(0), ref = useDialog(open, close);
  useEffect(() => { if (open) { setQ(''); setN(0); } }, [open]);
  const ir = (x: string) => () => go(href('admin', x));
  const l = useMemo((): R[] => {
    const w = norm(q).split(/\s+/).filter(Boolean), va = (s: string) => w.every((x) => norm(s).includes(x));
    const base: R[] = [{ k: 'np', t: 'Nuevo producto', i: 'plus', a: ir('productos_nuevo') }, { k: 'r', t: 'Resumen', i: 'chart', a: ir('') }, { k: 'p', t: 'Pedidos', i: 'bag', a: ir('pedidos') }, { k: 'pr', t: 'Productos', i: 'tag', a: ir('productos') }, { k: 'c', t: 'Categorías', i: 'layers', a: ir('categorias') }, { k: 'q', t: 'Consultas', i: 'chat', a: ir('consultas') }, { k: 'a', t: 'Ajustes', i: 'gear', a: ir('ajustes') }, ...extra];
    if (!w.length) return base;
    return [...base.filter((x) => va(x.t)),
      ...d.products.filter((p) => va(`${p.name} ${p.sku} ${p.sub}`)).slice(0, 6).map((p) => ({ k: 'P' + p.id, t: p.name, s: `${money(p.price)}, ${p.stock} en stock`, f: p.images[0] || '-', a: ir('productos_' + p.id) })),
      ...d.orders.filter((o) => va(`${o.number} ${o.name} ${o.phone} ${o.city}`)).slice(0, 6).map((o) => ({ k: 'O' + o.id, t: `Pedido ${o.number}`, s: `${o.name}, ${money(o.total)}`, i: 'bag' as IconName, a: ir('pedidos_' + o.number) }))];
  }, [q, d, extra]);
  useEffect(() => setN(0), [q]);
  useEffect(() => { document.getElementById('f-' + n)?.scrollIntoView({ block: 'nearest' }); }, [n]);
  if (!open) return null;
  const elegir = (r?: R) => { if (r) { close(); r.a(); } };
  return (
    <div className="modal finder"><button className="veil" onClick={close} aria-label="Cerrar" tabIndex={-1} />
      <div role="dialog" aria-modal="true" aria-label="Buscar en el panel" ref={ref} tabIndex={-1}>
        <label><Icon name="search" /><input data-autofocus id="f-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pedidos, productos o secciones" autoComplete="off" role="combobox" aria-expanded aria-controls="f-l" aria-activedescendant={'f-' + n}
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setN((n + 1) % Math.max(1, l.length)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setN((n + l.length - 1) % Math.max(1, l.length)); } else if (e.key === 'Enter') { e.preventDefault(); elegir(l[n]); } }} /></label>
        <ul id="f-l" role="listbox">{l.map((r, i) => <li key={r.k} id={'f-' + i} role="option" aria-selected={i === n} onPointerMove={() => { if (i !== n) setN(i); }} onClick={() => elegir(r)}>{r.f ? <span className="thumb"><Photo src={r.f === '-' ? '' : r.f} /></span> : <Icon name={r.i || 'right'} size={20} />}<span>{r.t}{r.s && <small>{r.s}</small>}</span></li>)}{!l.length && <li className="nada">No hay nada con ese nombre.</li>}</ul>
      </div>
    </div>
  );
}
