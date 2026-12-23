import { useMemo, useState } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import Photo from '../components/Photo';
import { int, money, norm } from '../lib/format';
import { go, href } from '../store/router';
import type { Panel, Product } from '../types';
import Editor from './Editor';
import { ask, csv, download, run } from './store';

const VER = { '': 'Todos', activos: 'A la venta', ocultos: 'Ocultos', bajo: 'Poco stock', cero: 'Sin stock' };
type Col = 'name' | 'price' | 'stock' | 'margen' | 'createdAt';
const margen = (p: Product) => (p.price ? (p.price - (p.cost || 0)) / p.price : 0);

/** Número que se edita en la misma fila. Guarda al salir o con Enter. */
function Cell({ v, label, save }: { v: number; label: string; save: (n: number) => void }) {
  const [t, setT] = useState<string | null>(null);
  const end = () => { const n = parseFloat((t ?? '').replace(',', '.')); if (t !== null && n >= 0 && n !== v) save(n); setT(null); };
  return <input className="cell" inputMode="decimal" aria-label={label} value={t ?? String(v).replace('.', ',')} onFocus={(e) => { setT(String(v)); requestAnimationFrame(() => e.target.select()); }} onChange={(e) => setT(e.target.value.replace(/[^\d.,]/g, ''))} onBlur={end} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { setT(null); requestAnimationFrame(() => (e.target as HTMLElement).blur()); } }} />;
}

export default function Products({ d, open }: { d: Panel; open: string }) {
  const [q, setQ] = useState(''), [cat, setCat] = useState(''), [ver, setVer] = useState<keyof typeof VER>(''), [ord, setOrd] = useState<[Col, 1 | -1]>(['createdAt', -1]), [sel, setSel] = useState<string[]>([]), [pc, setPc] = useState('');
  const nombre = Object.fromEntries(d.categories.map((c) => [c.id, c]));
  const list = useMemo(() => {
    const w = norm(q).trim();
    return d.products.filter((p) => (!w || norm(p.name + ' ' + p.sku + ' ' + p.sub).includes(w)) && (!cat || p.category === cat) && (!ver || (ver === 'activos' ? p.active : ver === 'ocultos' ? !p.active : ver === 'cero' ? !p.stock : p.stock > 0 && p.stock <= 5)))
      .sort((a, b) => { const [c, s] = ord; return s * (c === 'name' ? a.name.localeCompare(b.name, 'es') : c === 'margen' ? margen(a) - margen(b) : a[c] - b[c]); });
  }, [d, q, cat, ver, ord]);
  const marcados = d.products.filter((p) => sel.includes(p.id));
  const put = (p: Product, x: Partial<Product>, msg: string) => run(() => api.saveProduct(x, p.id), msg, true);
  const varios = async (f: (p: Product) => Promise<unknown>, msg: string) => { if (await run(async () => { for (const p of marcados) await f(p); }, msg, true)) { setSel([]); setPc(''); } };
  const head = (c: Col, t: string, cls = '') => <th className={cls} aria-sort={ord[0] === c ? (ord[1] > 0 ? 'ascending' : 'descending') : undefined}><button onClick={() => setOrd([c, ord[0] === c ? (-ord[1] as 1 | -1) : c === 'name' ? 1 : -1])}>{t}{ord[0] === c && <Icon name={ord[1] > 0 ? 'up' : 'down'} size={14} />}</button></th>;
  const subir = parseFloat(pc.replace(',', '.'));

  if (open) return <Editor key={open} d={d} p={d.products.find((x) => x.id === open) || null} />;
  return (
    <>
      <header className="page-h"><h1>Productos</h1><div className="acts">
        <a className="b only-s" href={href('admin', 'categorias')}><Icon name="layers" size={18} />Categorías</a>
        <button className="b" onClick={() => download('productos-sevara.csv', csv([['Código', 'Nombre', 'Categoría', 'Tipo', 'Precio', 'Costo', 'Stock', 'A la venta'], ...list.map((p) => [p.sku, p.name, nombre[p.category]?.name || '', p.sub, p.price, p.cost || 0, p.stock, p.active ? 'Sí' : 'No'])]))}><Icon name="download" size={18} />Bajar planilla</button>
        <a className="b dark" href={href('admin', 'productos_nuevo')}><Icon name="plus" size={18} />Nuevo producto</a></div></header>
      <div className="box flush">
        <div className="bar">
          <div className="tabs" role="group" aria-label="Mostrar">{(Object.keys(VER) as (keyof typeof VER)[]).map((k) => <button key={k} aria-pressed={ver === k} onClick={() => setVer(k)}>{VER[k]}</button>)}</div>
          <select id="p-cat" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoría"><option value="">Todas las categorías</option>{d.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <label className="find"><Icon name="search" size={20} /><input id="p-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o código" aria-label="Buscar productos" /></label>
        </div>
        {sel.length > 0 && (
          <div className="bulk" role="region" aria-label="Cambios en grupo"><strong>{sel.length} {sel.length === 1 ? 'elegido' : 'elegidos'}</strong>
            <span className="pc"><label htmlFor="pc">Cambiar precio</label><input id="pc" inputMode="decimal" value={pc} onChange={(e) => setPc(e.target.value.replace(/[^\d.,-]/g, ''))} placeholder="10" />%<button className="b" disabled={!subir || subir <= -100} onClick={() => varios((p) => api.saveProduct({ price: Math.round(p.price * (1 + subir / 100)) }, p.id), 'Precios actualizados')}>Aplicar</button></span>
            <button className="b" onClick={() => varios((p) => api.saveProduct({ active: true }, p.id), 'Ya están a la venta')}>Mostrar</button>
            <button className="b" onClick={() => varios((p) => api.saveProduct({ active: false }, p.id), 'Productos ocultos')}>Ocultar</button>
            <button className="b" onClick={async () => { if (await ask(`¿Borrar ${sel.length} ${sel.length === 1 ? 'producto' : 'productos'}?`, 'Borrar', 'No se puede deshacer. Si solo querés sacarlos de la web, ocultalos.')) varios((p) => api.removeProduct(p.id), 'Productos borrados'); }}>Borrar</button>
            <button className="ico" onClick={() => setSel([])} aria-label="Soltar la selección"><Icon name="close" size={20} /></button></div>
        )}
        {!list.length ? <p className="void">Ningún producto coincide con estos filtros.</p> : (
          <table className="tb prods"><thead><tr><th className="ck"><input id="all" type="checkbox" aria-label="Elegir todos" checked={list.every((p) => sel.includes(p.id))} onChange={(e) => setSel(e.target.checked ? list.map((p) => p.id) : [])} /></th>{head('name', 'Producto')}<th>Categoría</th>{head('price', 'Precio', 'r')}{head('stock', 'Stock', 'r')}{head('margen', 'Margen', 'r')}<th>Destacado</th><th>A la venta</th><th /></tr></thead>
            <tbody>{list.map((p) => (
              <tr key={p.id} className={p.active ? '' : 'off'}>
                <td className="ck"><input type="checkbox" aria-label={'Elegir ' + p.name} checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} /></td>
                <td className="p-n"><a href={href('admin', 'productos_' + p.id)}><span className="thumb"><Photo src={p.images[0]} /></span><span>{p.name}<small>{p.sku}</small></span></a></td>
                <td data-l="Categoría">{nombre[p.category]?.name}<small>{p.sub}</small></td>
                <td data-l="Precio" className="r"><Cell v={p.price} label={'Precio de ' + p.name} save={(price) => put(p, { price }, 'Precio guardado')} /></td>
                <td data-l="Stock" className={'r' + (p.stock <= 5 ? ' low-n' : '')}><Cell v={p.stock} label={'Stock de ' + p.name} save={(stock) => put(p, { stock }, 'Stock guardado')} /></td>
                <td data-l="Margen" className="r">{p.cost ? int(margen(p) * 100) + ' %' : 'Sin costo'}</td>
                <td data-l="Destacado"><button className={'star' + (p.featured ? ' on' : '')} aria-pressed={p.featured} aria-label={'Destacar ' + p.name} onClick={() => put(p, { featured: !p.featured }, p.featured ? 'Ya no está destacado' : 'Destacado')}><Icon name="star" /></button></td>
                <td data-l="A la venta"><button className="sw" role="switch" aria-checked={p.active} aria-label={'A la venta: ' + p.name} onClick={() => put(p, { active: !p.active }, p.active ? 'Oculto en la web' : 'Ya está a la venta')} /></td>
                <td className="p-a"><button className="ico" aria-label={'Duplicar ' + p.name} title="Duplicar" onClick={() => run(() => api.saveProduct({ ...p, name: p.name + ' (copia)', sku: '', active: false }), 'Copia creada, está oculta')}><Icon name="copy" size={20} /></button><a className="ico" href={href('admin', 'productos_' + p.id)} aria-label={'Editar ' + p.name} title="Editar"><Icon name="edit" size={20} /></a></td>
              </tr>))}</tbody></table>)}
        <p className="count">{list.length} de {d.products.length} productos. Invertidos en stock: {money(list.reduce((a, p) => a + (p.cost || 0) * p.stock, 0))}</p>
      </div>
    </>
  );
}
