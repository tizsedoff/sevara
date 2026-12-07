import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, AuthError } from '../../api';
import { useSite } from '../../site';
import type { Product } from '../../types';

export default function CategoriesTab({ onLogout }: { onLogout: () => void }) {
  const { categories, reload } = useSite();
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [moveTo, setMoveTo] = useState('');
  const [err, setErr] = useState('');

  const fail = useCallback((x: unknown) => {
    if (x instanceof AuthError) onLogout();
    else setErr((x as Error).message);
  }, [onLogout]);

  useEffect(() => {
    api.adminProducts().then(setProducts).catch(fail);
  }, [fail]);

  const run = async (fn: () => Promise<unknown>) => {
    setErr('');
    try {
      await fn();
      reload();
      api.adminProducts().then(setProducts).catch(fail);
    } catch (x) {
      fail(x);
    }
  };

  const count = (id: string) => products.filter((p) => p.category === id).length;

  const add = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.addCategory(name);
      setName('');
    });
  };

  const move = (i: number, d: number) => {
    const ids = categories.map((c) => c.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => api.reorderCategories(ids));
  };

  const startDelete = (id: string) => {
    if (count(id) === 0) {
      if (confirm('¿Eliminar esta categoría?')) run(() => api.removeCategory(id));
      return;
    }
    setDeleting(id);
    setMoveTo(categories.find((c) => c.id !== id)?.id || '');
  };

  return (
    <>
      <form className="atools" onSubmit={add}>
        <input className="search" placeholder="Nombre de la nueva categoría" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required aria-label="Nueva categoría" />
        <button className="btn sm" type="submit">+ Agregar categoría</button>
      </form>
      {err && <p className="msg err">{err}</p>}

      <ul className="clist">
        {categories.map((c, i) => (
          <li key={c.id}>
            {editing?.id === c.id ? (
              <form className="inline" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.renameCategory(c.id, editing.name); setEditing(null); }); }}>
                <input value={editing.name} onChange={(e) => setEditing({ id: c.id, name: e.target.value })} autoFocus maxLength={40} required aria-label="Nombre" />
                <button className="link" type="submit">Guardar</button>
                <button className="link" type="button" onClick={() => setEditing(null)}>Cancelar</button>
              </form>
            ) : (
              <>
                <span className="cn">{c.name}</span>
                <span className="cc">{count(c.id)} {count(c.id) === 1 ? 'producto' : 'productos'}</span>
                <span className="ract">
                  <button className="link" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Subir">↑</button>
                  <button className="link" onClick={() => move(i, 1)} disabled={i === categories.length - 1} aria-label="Bajar">↓</button>
                  <button className="link" onClick={() => setEditing({ id: c.id, name: c.name })}>Renombrar</button>
                  <button className="link danger" onClick={() => startDelete(c.id)}>Eliminar</button>
                </span>
              </>
            )}
            {deleting === c.id && (
              <div className="movebox">
                <span>Esta categoría tiene {count(c.id)} productos. Moverlos a:</span>
                <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                  {categories.filter((x) => x.id !== c.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                <button className="btn sm" onClick={() => run(async () => { await api.removeCategory(c.id, moveTo); setDeleting(null); })} disabled={!moveTo}>Mover y eliminar</button>
                <button className="btn sm ghost" onClick={() => setDeleting(null)}>Cancelar</button>
              </div>
            )}
          </li>
        ))}
        {categories.length === 0 && <li className="empty">No hay categorías. Agregá la primera arriba.</li>}
      </ul>
    </>
  );
}
