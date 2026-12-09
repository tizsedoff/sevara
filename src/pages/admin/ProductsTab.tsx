import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, AuthError } from '../../api';
import { useSite } from '../../site';
import { money, norm, type Product } from '../../types';
import ProductEditor from './ProductEditor';

export default function ProductsTab({ onLogout }: { onLogout: () => void }) {
  const { categories } = useSite();
  const [items, setItems] = useState<Product[] | null>(null);
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [err, setErr] = useState('');

  const fail = useCallback((x: unknown) => {
    if (x instanceof AuthError) onLogout();
    else setErr((x as Error).message);
  }, [onLogout]);

  const load = useCallback(() => {
    api.adminProducts().then(setItems).catch(fail);
  }, [fail]);
  useEffect(load, [load]);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name || '—';

  const shown = useMemo(() => {
    const s = norm(q.trim());
    return (items || []).filter((p) => (!cat || p.category === cat) && (!s || norm(p.name).includes(s)));
  }, [items, q, cat]);

  const patch = async (p: Product, change: Partial<Product>) => {
    try { await api.saveProduct({ ...p, ...change }); load(); } catch (x) { fail(x); }
  };
  const remove = async (p: Product) => {
    if (!confirm(`¿Eliminar “${p.name}”? No se puede deshacer.`)) return;
    try { await api.removeProduct(p.id); load(); } catch (x) { fail(x); }
  };
  const duplicate = (p: Product) => setEdit({ ...p, id: undefined, name: p.name + ' (copia)' });
  const blank = () => setEdit({ category: categories[0]?.id, currency: 'USD', price: 0, images: [], active: true, available: true });

  return (
    <>
      <div className="atools">
        <input className="search" placeholder="Buscar en mis productos" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
        <select className="sort" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar por categoría">
          <option value="">Todas las categorías</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="btn sm" onClick={blank} disabled={categories.length === 0}>+ Nuevo producto</button>
      </div>
      {categories.length === 0 && <p className="msg">Primero creá al menos una categoría en la pestaña Categorías.</p>}
      {err && <p className="msg err">{err}</p>}

      <div className="tablewrap">
        <table>
          <thead>
            <tr><th></th><th>Producto</th><th>Categoría</th><th>Precio</th><th>En la tienda</th><th>Stock</th><th></th></tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id} className={p.active ? '' : 'off'}>
                <td>{p.images[0] ? <img className="mini" src={p.images[0]} alt="" /> : <span className="mini ph" />}</td>
                <td className="pn">{p.name}</td>
                <td>{catName(p.category)}</td>
                <td>{money(p)}</td>
                <td><button className="pill" onClick={() => patch(p, { active: !p.active })}>{p.active ? 'Visible' : 'Oculto'}</button></td>
                <td><button className={'pill' + (p.available ? '' : ' warn')} onClick={() => patch(p, { available: !p.available })}>{p.available ? 'Disponible' : 'Agotado'}</button></td>
                <td className="ract">
                  <button className="link" onClick={() => setEdit(p)}>Editar</button>
                  <button className="link" onClick={() => duplicate(p)}>Duplicar</button>
                  <button className="link danger" onClick={() => remove(p)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {items && shown.length === 0 && (
              <tr><td colSpan={7} className="empty">{items.length === 0 ? 'Todavía no hay productos. Creá el primero con “Nuevo producto”.' : 'Ningún producto coincide.'}</td></tr>
            )}
            {!items && <tr><td colSpan={7} className="empty">Cargando…</td></tr>}
          </tbody>
        </table>
      </div>

      {edit && <ProductEditor initial={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} onLogout={onLogout} />}
    </>
  );
}
