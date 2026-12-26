import { useState, type DragEvent } from 'react';
import Icon from '../components/Icon';
import { ago, int, money } from '../lib/format';
import { go, href } from '../store/router';
import type { Order, Status } from '../types';

const COLS: [Status, string][] = [['nuevo', 'Sin confirmar'], ['confirmado', 'Confirmado'], ['enviado', 'Enviado'], ['entregado', 'Entregado']];
/** Los pedidos como tarjetas: se arrastran de una etapa a la otra. */
export default function Board({ list, mover }: { list: Order[]; mover: (o: Order, s: Status) => void }) {
  const [lleva, setLleva] = useState(''), [sobre, setSobre] = useState('');
  const soltar = (e: DragEvent, s: Status) => { e.preventDefault(); const o = list.find((x) => x.id === lleva); setSobre(''); setLleva(''); if (o && o.status !== s) mover(o, s); };
  return (
    <div className="board">{COLS.map(([s, t], c) => {
      const l = list.filter((o) => o.status === s);
      return (
        <section key={s} className={sobre === s ? 'sobre' : ''} aria-label={t} onDragOver={(e) => { e.preventDefault(); if (sobre !== s) setSobre(s); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setSobre(''); }} onDrop={(e) => soltar(e, s)}>
          <header><h2>{t}</h2><span>{int(l.length)}{l.length > 0 && `, ${money(l.reduce((a, o) => a + o.total, 0))}`}</span></header>
          <ul>{l.slice(0, 40).map((o) => (
            <li key={o.id} draggable className={lleva === o.id ? 'va' : ''} onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', o.id); setLleva(o.id); }} onDragEnd={() => { setLleva(''); setSobre(''); }} onClick={(e) => { if (!(e.target as Element).closest('button,a')) go(href('admin', 'pedidos_' + o.number)); }}>
              <p><a href={href('admin', 'pedidos_' + o.number)}><strong>{o.name}</strong></a><b>{money(o.total)}</b></p>
              <p className="mut">{o.items.map((i) => (i.qty > 1 ? i.qty + ' × ' : '') + i.name).join(', ')}</p>
              <p className="mut"><span>{o.number}, {ago(o.createdAt)}</span>{COLS[c + 1] && <button onClick={() => mover(o, COLS[c + 1][0])} aria-label={`Pasar el pedido ${o.number} a ${COLS[c + 1][1].toLowerCase()}`}><Icon name="right" size={18} /></button>}</p>
            </li>))}{!l.length && <li className="nada">{lleva ? 'Soltalo acá' : 'Nada por ahora'}</li>}</ul>
        </section>);
    })}</div>
  );
}
