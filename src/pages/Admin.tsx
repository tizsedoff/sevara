import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, getToken, setToken } from '../api';
import { CATEGORIES, money, type Product } from '../types';

const EMPTY: Product = {
  id: '', name: '', category: CATEGORIES[0], price: 0, currency: 'USD',
  description: '', image: '', featured: false, active: true,
};

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const go = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { token } = await api.login(pw);
      setToken(token);
      onOk();
    } catch (x) {
      setErr((x as Error).message);
    }
  };
  return (
    <div className="wrap login">
      <h2>Administración</h2>
      <form onSubmit={go} className="aform">
        <label>Contraseña
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn solid" type="submit">Entrar</button>
      </form>
    </div>
  );
}

function Editor({ initial, onClose, onSaved }: { initial: Product; onClose: () => void; onSaved: () => void }) {
  const [p, setP] = useState<Product>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((s) => ({ ...s, [k]: v }));

  const onFile = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = async () => {
      try {
        setBusy(true);
        const { url } = await api.upload(String(r.result));
        set('image', url);
      } catch (x) {
        setErr((x as Error).message);
      } finally {
        setBusy(false);
      }
    };
    r.readAsDataURL(f);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      setBusy(true);
      await api.save(p);
      onSaved();
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={onClose}>
      <form className="aform sheet" onSubmit={save} onClick={(e) => e.stopPropagation()}>
        <h3>{p.id ? 'Editar producto' : 'Nuevo producto'}</h3>
        <label>Nombre<input value={p.name} onChange={(e) => set('name', e.target.value)} required /></label>
        <div className="row">
          <label>Categoría
            <select value={p.category} onChange={(e) => set('category', e.target.value)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Precio
            <input type="number" min={0} step="any" value={p.price} onChange={(e) => set('price', Number(e.target.value))} />
          </label>
          <label>Moneda
            <select value={p.currency} onChange={(e) => set('currency', e.target.value)}>
              <option>USD</option><option>ARS</option>
            </select>
          </label>
        </div>
        <label>Descripción<textarea rows={4} value={p.description} onChange={(e) => set('description', e.target.value)} /></label>
        <label>Imagen
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
        {p.image && <img className="thumb" src={p.image} alt="Vista previa" />}
        <div className="row checks">
          <label className="chk"><input type="checkbox" checked={p.featured} onChange={(e) => set('featured', e.target.checked)} /> Destacado</label>
          <label className="chk"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} /> Visible en la tienda</label>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="acts">
          <button className="btn solid" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
          <button className="btn" type="button" onClick={onClose}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!getToken());
  const [items, setItems] = useState<Product[]>([]);
  const [edit, setEdit] = useState<Product | null>(null);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await api.adminProducts());
    } catch {
      setToken('');
      setAuthed(false);
    }
  }, []);

  useEffect(() => { if (authed) load(); }, [authed, load]);

  const remove = async (p: Product) => {
    if (!confirm(`¿Eliminar “${p.name}”? Esta acción no se puede deshacer.`)) return;
    try { await api.remove(p.id); load(); } catch (x) { setErr((x as Error).message); }
  };
  const toggle = async (p: Product) => {
    try { await api.save({ ...p, active: !p.active }); load(); } catch (x) { setErr((x as Error).message); }
  };

  if (!authed) return <Login onOk={() => setAuthed(true)} />;

  return (
    <div className="wrap admin">
      <div className="admin-top">
        <h2>Productos <small>({items.length})</small></h2>
        <div className="acts">
          <button className="btn solid" onClick={() => setEdit({ ...EMPTY })}>Nuevo producto</button>
          <button className="btn" onClick={() => { setToken(''); setAuthed(false); }}>Salir</button>
        </div>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="tablewrap">
        <table>
          <thead><tr><th></th><th>Nombre</th><th>Categoría</th><th>Precio</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id} className={p.active ? '' : 'off'}>
                <td>{p.image ? <img className="mini" src={p.image} alt="" /> : <span className="mini ph" />}</td>
                <td>{p.name}{p.featured && <em className="tag">Destacado</em>}</td>
                <td>{p.category}</td>
                <td>{money(p)}</td>
                <td><button className="link" onClick={() => toggle(p)}>{p.active ? 'Visible' : 'Oculto'}</button></td>
                <td className="ract">
                  <button className="link" onClick={() => setEdit(p)}>Editar</button>
                  <button className="link danger" onClick={() => remove(p)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={6} className="empty">Todavía no hay productos. Creá el primero con “Nuevo producto”.</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <Editor initial={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </div>
  );
}
