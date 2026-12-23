import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import End from '../components/End';
import Stand from '../components/Stand';
import { money, norm, off } from '../lib/format';
import { reduced } from '../lib/hooks';
import { ordered } from '../lib/order';
import { href, useRoute } from '../store/router';
import { add, track, useShop } from '../store/shop';
import type { Product } from '../types';

const ORDEN = { tienda: 'Por categoría', menor: 'Menor precio', mayor: 'Mayor precio', nuevo: 'Lo más nuevo' };
type Orden = keyof typeof ORDEN;
let memo = { q: '', orden: 'tienda' as Orden, lista: false };

/** Un estante: el nombre a la izquierda y los productos en fila. Si no entran, se desliza. */
function Shelf({ title, link, n, children }: { title: string; link?: string; n: number; children: ReactNode }) {
  const t = useRef<HTMLDivElement>(null), [m, setM] = useState({ a: false, b: false });
  useEffect(() => {
    const e = t.current!, f = () => setM({ a: e.scrollLeft > 4, b: e.scrollLeft < e.scrollWidth - e.clientWidth - 4 });
    f(); const ro = new ResizeObserver(f); ro.observe(e); e.addEventListener('scroll', f, { passive: true });
    return () => { ro.disconnect(); e.removeEventListener('scroll', f); };
  }, [n]);
  const mv = (d: number) => t.current!.scrollBy({ left: d * t.current!.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  return (
    <section className="shelf">
      <header><h2>{link ? <a href={link}>{title}</a> : title}</h2>{(m.a || m.b) && <span className="mv"><button onClick={() => mv(-1)} disabled={!m.a} aria-label={title + ', anteriores'}>←</button><button onClick={() => mv(1)} disabled={!m.b} aria-label={title + ', siguientes'}>→</button></span>}</header>
      <div className="row" ref={t} tabIndex={0} aria-label={title}>{children}</div>
    </section>
  );
}
const Fila = ({ p, sub }: { p: Product; sub: string }) => <li><a href={href('producto', p.id)}>{p.name}</a><span>{sub}</span><span>{p.stock ? p.stock + ' en stock' : 'Sin stock'}</span><b>{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</b><button disabled={!p.stock} onClick={() => add(p)}>Sumar</button></li>;

export default function Catalog() {
  const site = useShop().site!, { categories } = site, { id } = useRoute(), cat = categories.find((c) => c.id === id);
  const [q, setQ] = useState(memo.q), [orden, setOrden] = useState(memo.orden), [lista, setLista] = useState(memo.lista);
  memo = { q, orden, lista };
  const nombre = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const todos = useMemo(() => ordered(site), [site]);
  // el menú muestra solo categorías con productos; con una sola no hace falta
  const conProductos = categories.filter((c) => c.id === id || todos.some((p) => p.category === c.id));
  const w = norm(q).split(/\s+/).filter(Boolean);
  const list = todos.filter((p) => (!cat || p.category === cat.id) && w.every((x) => norm([p.name, p.sub, nombre[p.category], p.sku, p.description].join(' ')).includes(x)))
    .sort((a, b) => (orden === 'menor' ? a.price - b.price : orden === 'mayor' ? b.price - a.price : orden === 'nuevo' ? b.createdAt - a.createdAt : 0));
  useEffect(() => { const t = norm(q).trim(); if (t.length < 3) return; const k = setTimeout(() => track(list.length ? 'busqueda' : 'sin-resultado', t), 1200); return () => clearTimeout(k); }, [q]);

  const estantes = cat
    ? [...cat.subs, ''].map((s) => ({ k: s || 'otros', title: s || (cat.subs.length ? 'Otros' : cat.name), link: undefined, l: list.filter((p) => (s ? p.sub === s : !cat.subs.includes(p.sub))) }))
    : categories.map((c) => ({ k: c.id, title: c.name, link: href('catalogo', c.id), l: list.filter((p) => p.category === c.id) }));
  const enEstantes = orden === 'tienda' && !w.length;
  const pedir = () => { const d = document.getElementById('pedir') as HTMLDetailsElement; d.open = true; d.scrollIntoView({ behavior: 'smooth' }); };
  if (!todos.length) return <><main className="cat"><h1 className="big none">Todavía no hay productos en el catálogo. <button onClick={pedir}>Contanos qué buscás</button>.</h1></main><End /></>;
  return (
    <>
      <main className="cat">
        <h1 className="vh">{cat ? cat.name : 'Catálogo'}</h1>
        <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={cat ? `Buscar en ${cat.name.toLowerCase()}` : `Buscar en ${todos.length} productos`} aria-label="Buscar productos" autoComplete="off" enterKeyHint="search" />
        <div className="cat-bar">
          <nav aria-label="Categorías">{conProductos.length > 1 && <a href={href('catalogo')} aria-current={!cat ? 'page' : undefined}>Todo</a>}{conProductos.length > 1 && conProductos.map((c) => <a key={c.id} href={href('catalogo', c.id)} aria-current={cat?.id === c.id ? 'page' : undefined}>{c.name}</a>)}</nav>
          <p><select id="orden" aria-label="Ordenar" value={orden} onChange={(e) => setOrden(e.target.value as Orden)}>{Object.entries(ORDEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button onClick={() => setLista(!lista)}>{lista ? 'Con fotos' : 'En lista'}</button></p>
        </div>
        {!list.length ? <p className="big none">{w.length ? `No tenemos “${q.trim()}”.` : 'Todavía no hay productos acá.'} <button onClick={() => setQ('')}>Ver todo</button> o <button onClick={pedir}>pedinos que lo busquemos</button>.</p>
          : lista ? <ul className="idx">{list.map((p) => <Fila key={p.id} p={p} sub={cat ? p.sub : nombre[p.category]} />)}</ul>
          : enEstantes ? estantes.filter((e) => e.l.length).map((e, k) => <Shelf key={e.k} title={e.title} link={e.link} n={e.l.length}>{e.l.map((p) => <Stand key={p.id} p={p} eager={k < 2} />)}</Shelf>)
          : <div className="wall">{list.map((p) => <Stand key={p.id} p={p} />)}</div>}
      </main>
      <End />
    </>
  );
}
