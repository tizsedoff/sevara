import { useEffect, useState } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import type { Category, Panel } from '../types';
import { run } from './store';

export default function Categories({ d }: { d: Panel }) {
  const [l, setL] = useState<Partial<Category>[]>(d.categories), [busy, setBusy] = useState(false);
  useEffect(() => setL(d.categories), [d]);
  const sucio = JSON.stringify(l) !== JSON.stringify(d.categories);
  const put = (i: number, x: Partial<Category>) => setL(l.map((c, k) => (k === i ? { ...c, ...x } : c)));
  const mv = (i: number, j: number) => { const n = [...l]; n.splice(j, 0, n.splice(i, 1)[0]); setL(n); };
  const cant = (id?: string) => d.products.filter((p) => p.category === id).length;
  const save = async () => { setBusy(true); await run(() => api.saveCategories(l.map((c) => ({ ...c, subs: (c.subs || []).filter((s) => s.trim()) }))), 'Categorías guardadas', true); setBusy(false); };
  return (
    <>
      <header className="page-h"><h1>Categorías</h1><div className="acts">{sucio && <button className="b" onClick={() => setL(d.categories)}>Descartar</button>}<button className="b dark" disabled={!sucio || busy} onClick={save}>{busy ? 'Guardando…' : 'Guardar cambios'}</button></div></header>
      <p className="lead">Este es el orden de la línea y del catálogo.</p>
      <ul className="catl">
        {l.map((c, i) => (
          <li className="box" key={c.id || 'n' + i}>
            <span className="mv"><button className="ico" disabled={!i} onClick={() => mv(i, i - 1)} aria-label={'Subir ' + c.name}><Icon name="up" size={20} /></button><button className="ico" disabled={i === l.length - 1} onClick={() => mv(i, i + 1)} aria-label={'Bajar ' + c.name}><Icon name="down" size={20} /></button></span>
            <label htmlFor={'cn' + i}>Nombre<input id={'cn' + i} value={c.name} maxLength={40} onChange={(e) => put(i, { name: e.target.value })} /></label>
            <label htmlFor={'cs' + i}>Tipos, separados por coma<input id={'cs' + i} value={(c.subs || []).join(', ')} onChange={(e) => put(i, { subs: e.target.value.split(',').map((s, k) => (k ? s.replace(/^ /, '') : s)) })} placeholder="Audio, Cámaras" /></label>
            <span className="cant">{cant(c.id)} {cant(c.id) === 1 ? 'producto' : 'productos'}</span>
            <button className="ico" onClick={() => setL(l.filter((_, k) => k !== i))} disabled={cant(c.id) > 0} title={cant(c.id) ? 'Primero mové sus productos a otra categoría' : 'Borrar'} aria-label={'Borrar ' + c.name}><Icon name="trash" size={20} /></button>
          </li>
        ))}
      </ul>
      <button className="b" onClick={() => setL([...l, { name: '', subs: [] }])}><Icon name="plus" size={18} />Nueva categoría</button>
    </>
  );
}
