import { useEffect, useMemo, useRef, useState } from 'react';
import Bar from '../components/Bar';
import End, { pedir } from '../components/End';
import Ficha from '../components/Ficha';
import Shelf from '../components/Shelf';
import Stand from '../components/Stand';
import Sumar from '../components/Sumar';
import { money, norm, off } from '../lib/format';
import { ordered } from '../lib/order';
import { seo } from '../lib/seo';
import { href, reordenar, useRoute } from '../store/router';
import { track, useShop } from '../store/shop';
import type { Product } from '../types';

const ORDEN = { tienda: 'Por categoría', menor: 'Menor precio', mayor: 'Mayor precio', nuevo: 'Lo más nuevo' };
type Orden = keyof typeof ORDEN;
let memo = { q: '', orden: 'tienda' as Orden, lista: false };

const Fila = ({ p, sub }: { p: Product; sub: string }) => <li><a href={href('producto', p.id)}>{p.name}</a><span>{sub}</span><span>{p.stock ? p.stock + ' en stock' : 'Sin stock'}</span><b>{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</b>{p.stock ? <Sumar p={p} className="" label={`Sumar ${p.name} al pedido`}>Sumar</Sumar> : <button disabled>Sumar</button>}</li>;

export default function Catalog() {
  const site = useShop().site!, { categories } = site, { page, id: ruta } = useRoute();
  // /producto/x es el catálogo de su categoría con ese producto abierto arriba
  const sel = page === 'producto' ? site.products.find((p) => p.id === ruta) : undefined, id = page === 'producto' ? sel?.category || '' : ruta, cat = categories.find((c) => c.id === id);
  const [q, setQ] = useState(memo.q), [orden, setOrden] = useState(memo.orden), [lista, setLista] = useState(memo.lista), [compra, setCompra] = useState(false), nav = useRef<HTMLElement>(null);
  memo = { q, orden, lista };
  const nombre = Object.fromEntries(categories.map((c) => [c.id, c.name]));
  const todos = useMemo(() => ordered(site), [site]);
  // el menú muestra solo categorías con productos; con una sola no hace falta
  const conProductos = categories.filter((c) => c.id === id || todos.some((p) => p.category === c.id));
  const w = norm(q).split(/\s+/).filter(Boolean);
  const list = todos.filter((p) => (!cat || p.category === cat.id) && w.every((x) => norm([p.name, p.sub, nombre[p.category], p.sku, p.description].join(' ')).includes(x)))
    .sort((a, b) => (orden === 'menor' ? a.price - b.price : orden === 'mayor' ? b.price - a.price : orden === 'nuevo' ? b.createdAt - a.createdAt : 0));
  useEffect(() => { const t = norm(q).trim(); if (t.length < 3 || sel) return; const k = setTimeout(() => track(list.length ? 'busqueda' : 'sin-resultado', t), 1200); return () => clearTimeout(k); }, [q]);

  const vista = sel ? todos.filter((p) => p.category === id && p.id !== sel.id) : list;
  const tipos = cat ? [...cat.subs, ''].map((s) => ({ k: s || 'otros', title: s || 'Otros', link: undefined as string | undefined, l: vista.filter((p) => (s ? p.sub === s : !cat.subs.includes(p.sub))) })) : [];
  // dentro de una categoría se separa por tipo solo si hay para llenar más de un estante
  // en el celular el menú se desliza: que la categoría actual quede siempre a la vista
  useEffect(() => { const n = nav.current, a = n?.querySelector<HTMLElement>('[aria-current]'); if (n && a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }, [id]);
  const estantes = !cat ? categories.map((c) => ({ k: c.id, title: c.name, link: href('catalogo', c.id), l: vista.filter((p) => p.category === c.id) }))
    : tipos.filter((t) => t.l.length > 1).length > 1 ? tipos
    : [{ k: cat.id, title: sel ? `Más de ${cat.name.toLowerCase()}` : cat.name, link: sel && href('catalogo', cat.id), l: tipos.flatMap((t) => t.l) }];
  const enEstantes = !!sel || (orden === 'tienda' && !w.length);
  useEffect(() => (sel ? seo(sel.name, sel.description, sel) : seo(cat ? cat.name : 'Catálogo', cat ? `${cat.name}: precios y stock al día. Armás el pedido en la web y lo cerramos por WhatsApp.` : '')), [sel?.id, cat?.id]);
  if (page === 'producto' && !sel) return <><main className="cat"><h1 className="big none">Ese producto ya no está. <a href={href('catalogo')}>Ver el catálogo</a>.</h1></main><End /></>;
  if (!todos.length) return <><main className="cat"><h1 className="big none">Todavía no hay productos en el catálogo. <button onClick={pedir}>Contanos qué buscás</button>.</h1></main><End /></>;
  return (
    <>
      <main className={'cat' + (sel ? ' abierto' : '')}>
        {!sel && <h1 className="vh">{cat ? cat.name : 'Catálogo'}</h1>}
        {!sel && <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={cat ? `Buscar en ${cat.name.toLowerCase()}` : `Buscar en ${todos.length} productos`} aria-label="Buscar productos" autoComplete="off" enterKeyHint="search" />}
        <div className="cat-bar">
          <nav aria-label="Categorías" ref={nav}>{(sel || conProductos.length > 1) && <a href={href('catalogo')} aria-current={!cat ? 'page' : undefined}>Todo</a>}{(sel || conProductos.length > 1) && conProductos.map((c) => <a key={c.id} href={href('catalogo', c.id)} aria-current={cat?.id === c.id ? 'page' : undefined}>{c.name}</a>)}</nav>
          {sel ? <p><a href={href('catalogo', id)}>Cerrar</a></p> : <p><select id="orden" aria-label="Ordenar" value={orden} onChange={(e) => { const v = e.target.value as Orden; reordenar(() => setOrden(v)); }}>{Object.entries(ORDEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><button onClick={() => reordenar(() => setLista(!lista))}>{lista ? 'Con fotos' : 'En lista'}</button></p>}
        </div>
        {sel && <Ficha key={sel.id} p={sel} alBajar={setCompra} />}
        {!sel && !list.length ? <p className="big none">{w.length ? `No tenemos “${q.trim()}”.` : 'Todavía no hay productos acá.'} <button onClick={() => setQ('')}>Ver todo</button> o <button onClick={pedir}>pedinos que lo busquemos</button>.</p>
          : lista && !sel ? <ul className="idx">{list.map((p) => <Fila key={p.id} p={p} sub={cat ? p.sub : nombre[p.category]} />)}</ul>
          : enEstantes ? estantes.filter((e) => e.l.length).map((e, k) => <Shelf key={e.k} title={e.title} link={e.link} n={e.l.length}>{e.l.map((p) => <Stand key={p.id} p={p} eager={k < 2 && !sel} />)}</Shelf>)
          : <div className="wall">{list.map((p) => <Stand key={p.id} p={p} />)}</div>}
      </main>
      <Bar si={!compra} />
      <End />
    </>
  );
}
