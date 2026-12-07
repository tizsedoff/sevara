import { useState, type FormEvent } from 'react';
import { api, AuthError, prepareImage } from '../../api';
import { useSite } from '../../site';
import type { Product } from '../../types';

interface Props {
  initial: Partial<Product>;
  onClose: () => void;
  onSaved: () => void;
  onLogout: () => void;
}

export default function ProductEditor({ initial, onClose, onSaved, onLogout }: Props) {
  const { categories } = useSite();
  const [p, setP] = useState<Partial<Product>>(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const images = p.images || [];
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((s) => ({ ...s, [k]: v }));

  const fail = (x: unknown) => {
    if (x instanceof AuthError) return onLogout();
    setErr((x as Error).message);
  };

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setBusy(true);
    setErr('');
    try {
      let list = [...images];
      for (const f of Array.from(files)) {
        if (list.length >= 6) break;
        const { url } = await api.upload(await prepareImage(f));
        list = [...list, url];
      }
      set('images', list);
    } catch (x) {
      fail(x);
    } finally {
      setBusy(false);
    }
  };

  const move = (i: number, d: number) => {
    const l = [...images];
    const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    set('images', l);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.saveProduct(p);
      onSaved();
    } catch (x) {
      fail(x);
      setBusy(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" onClick={onClose}>
      <form className="aform sheet" onSubmit={save} onClick={(e) => e.stopPropagation()}>
        <h2>{p.id ? 'Editar producto' : 'Nuevo producto'}</h2>

        <label>Nombre
          <input value={p.name || ''} onChange={(e) => set('name', e.target.value)} required maxLength={140} />
        </label>

        <div className="row">
          <label>Categoría
            <select value={p.category || ''} onChange={(e) => set('category', e.target.value)} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Precio (0 = consultar)
            <input type="number" min={0} step="any" value={p.price ?? 0} onChange={(e) => set('price', Number(e.target.value))} />
          </label>
          <label>Moneda
            <select value={p.currency || 'USD'} onChange={(e) => set('currency', e.target.value)}>
              <option value="USD">USD</option>
              <option value="ARS">ARS</option>
            </select>
          </label>
        </div>

        <label>Descripción
          <textarea rows={4} value={p.description || ''} onChange={(e) => set('description', e.target.value)} maxLength={2000} />
        </label>

        <div className="field">
          <span className="lbl">Fotos (hasta 6; la primera es la principal)</span>
          <div className="imgs">
            {images.map((u, i) => (
              <div className="imgbox" key={u}>
                <img src={u} alt="" />
                {i === 0 && <em>Principal</em>}
                <div className="imgact">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover antes">←</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === images.length - 1} aria-label="Mover después">→</button>
                  <button type="button" onClick={() => set('images', images.filter((_, k) => k !== i))} aria-label="Quitar foto">✕</button>
                </div>
              </div>
            ))}
            {images.length < 6 && (
              <label className="addimg">
                + Agregar
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
              </label>
            )}
          </div>
        </div>

        <div className="row checks">
          <label className="chk"><input type="checkbox" checked={p.active !== false} onChange={(e) => set('active', e.target.checked)} /> Visible en la tienda</label>
          <label className="chk"><input type="checkbox" checked={p.available !== false} onChange={(e) => set('available', e.target.checked)} /> Hay stock</label>
        </div>

        {err && <p className="msg err">{err}</p>}
        <div className="acts">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
          <button className="btn ghost" type="button" onClick={onClose}>Cancelar</button>
        </div>
      </form>
    </div>
  );
}
