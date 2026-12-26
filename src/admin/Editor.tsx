import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import Photo from '../components/Photo';
import Stand from '../components/Stand';
import { money } from '../lib/format';
import { isCutout, prepareImage, sinFondo } from '../lib/image';
import { go, href } from '../store/router';
import { toast } from '../store/shop';
import type { Panel, Product } from '../types';
import { ask, run } from './store';

const MODELOS = ['auriculares', 'parlante', 'smartwatch', 'lampara', 'pava', 'frascos', 'valija', 'lentes', 'reloj', 'secador', 'jade', 'espejo', 'botella', 'mancuernas', 'masajeadora', 'taladro', 'linterna', 'multimetro'];
const NUEVO: Omit<Product, 'id' | 'createdAt'> = { sku: '', name: '', category: '', sub: '', price: 0, oldPrice: 0, cost: 0, stock: 0, description: '', specs: [], colors: [], images: [], model: '', featured: false, active: true };

export default function Editor({ d, p }: { d: Panel; p: Product | null }) {
  const [f, setF] = useState<any>(() => { const x: any = p ? { ...p } : { ...NUEVO, category: d.categories[0]?.id || '' }; for (const k of ['price', 'oldPrice', 'cost', 'stock']) x[k] = x[k] ? String(x[k]) : p && k !== 'oldPrice' ? '0' : ''; return x; });
  const [busy, setBusy] = useState(false), [up, setUp] = useState(0), [over, setOver] = useState(false), [auto, setAuto] = useState(true), [proc, setProc] = useState('');
  const orig = useRef<Record<string, string>>({}); // para volver a la foto como estaba
  const file = useRef<HTMLInputElement>(null), drag = useRef(-1);
  const put = (x: object) => setF((o: any) => ({ ...o, ...x }));
  const n = (k: string) => parseFloat(String(f[k]).replace(',', '.')) || 0;
  const cat = d.categories.find((c) => c.id === f.category);
  const back = href('admin', 'productos');
  const gan = n('price') - n('cost');

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true);
    const ok = await run(() => api.saveProduct({ ...f, price: n('price'), oldPrice: n('oldPrice'), cost: n('cost'), stock: n('stock') }, p?.id), p ? 'Cambios guardados' : 'Producto creado', true);
    setBusy(false); if (ok) go(back);
  };
  const files = async (l: FileList | null) => {
    for (const x of [...(l || [])].slice(0, 8 - f.images.length)) {
      setUp((v) => v + 1);
      try { const url = await api.upload(await prepareImage(x, 1200, auto ? 1 : 0)); setF((o: any) => ({ ...o, images: [...o.images, url] })); if (auto && !isCutout(url)) toast('Esa foto quedó con su fondo: no es de un solo color.'); } catch (e) { toast((e as Error).message); }
      setUp((v) => v - 1);
    }
    if (file.current) file.current.value = '';
  };
  const recortar = async (s: string, i: number) => {
    setProc(s);
    try { const url = await api.upload(await sinFondo(s)); orig.current[url] = s; setF((o: any) => ({ ...o, images: o.images.map((x: string, k: number) => (k === i ? url : x)) })); } catch (e) { toast((e as Error).message); }
    setProc('');
  };
  const mv = (a: number, b: number) => { if (b < 0 || b >= f.images.length || a < 0) return; const l = [...f.images]; l.splice(b, 0, l.splice(a, 1)[0]); put({ images: l }); };
  const drop = (e: DragEvent, i: number) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) files(e.dataTransfer.files); else mv(drag.current, i); drag.current = -1; };
  const inp = (k: string, label: string, x: object = {}) => <label htmlFor={'e-' + k}>{label}<input id={'e-' + k} value={f[k]} onChange={(e) => put({ [k]: e.target.value })} {...x} /></label>;
  const nume = (k: string, label: string, hint = '') => <label htmlFor={'e-' + k}>{label}<input id={'e-' + k} inputMode="decimal" value={f[k]} placeholder="0" onChange={(e) => put({ [k]: e.target.value.replace(/[^\d.,]/g, '') })} />{hint && <small>{hint}</small>}</label>;
  const vista = { ...f, id: p?.id || 'x', name: f.name || 'Nombre del producto', price: n('price'), oldPrice: n('oldPrice'), stock: n('stock'), createdAt: 0 } as Product;

  return (
    <form className="editor" onSubmit={save}>
      <header className="page-h"><div><a className="back" href={back}><Icon name="left" size={18} />Productos</a><h1>{p ? p.name : 'Nuevo producto'}</h1></div>
        <div className="acts">{p && <button type="button" className="b" onClick={async () => { if (await ask(`¿Borrar “${p.name}”?`, 'Borrar', 'No se puede deshacer. Los pedidos anteriores no cambian.')) { await run(() => api.removeProduct(p.id), 'Producto borrado', true); go(back); } }}><Icon name="trash" size={18} />Borrar</button>}<button className="b dark" disabled={busy || up > 0}>{busy ? 'Guardando…' : p ? 'Guardar cambios' : 'Crear producto'}</button></div></header>
      <div className="g">
        <div className="s8 stack">
          <fieldset className="box"><legend>Lo principal</legend>
            {inp('name', 'Nombre', { required: true, maxLength: 140 })}
            <label htmlFor="e-desc">Descripción<textarea id="e-desc" rows={4} value={f.description} onChange={(e) => put({ description: e.target.value })} /></label>
            <div className="f3"><label htmlFor="e-cat">Categoría<select id="e-cat" required value={f.category} onChange={(e) => put({ category: e.target.value, sub: '' })}>{d.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
              <label htmlFor="e-sub">Tipo<select id="e-sub" value={f.sub} onChange={(e) => put({ sub: e.target.value })}><option value="">Sin tipo</option>{cat?.subs.map((s) => <option key={s}>{s}</option>)}</select></label>{inp('sku', 'Código', { maxLength: 30 })}</div></fieldset>

          <fieldset className="box"><legend>Fotos</legend>
            <ul className={'pics' + (over ? ' over' : '')} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => drop(e, f.images.length - 1)}>
              {f.images.map((s: string, i: number) => <li key={s.slice(-60) + i} draggable onDragStart={() => { drag.current = i; }} onDrop={(e) => { e.stopPropagation(); drop(e, i); }}><Photo src={s} eager />{i === 0 && <em>Principal</em>}
                {orig.current[s] ? <button type="button" className="fon" onClick={() => put({ images: f.images.map((x: string) => (x === s ? orig.current[s] : x)) })}>Volver a la original</button> : !isCutout(s) && <button type="button" className="fon" disabled={!!proc} onClick={() => recortar(s, i)}>{proc === s ? 'Recortando…' : 'Quitar fondo'}</button>}
                <span><button type="button" onClick={() => mv(i, i - 1)} disabled={!i} aria-label="Mover antes"><Icon name="left" size={18} /></button><button type="button" onClick={() => mv(i, i + 1)} disabled={i === f.images.length - 1} aria-label="Mover después"><Icon name="right" size={18} /></button><button type="button" onClick={() => put({ images: f.images.filter((_: string, k: number) => k !== i) })} aria-label="Quitar foto"><Icon name="trash" size={18} /></button></span></li>)}
              {f.images.length < 8 && <li className="add"><button type="button" onClick={() => file.current?.click()}><Icon name="plus" />{up ? 'Subiendo…' : 'Agregar fotos'}</button></li>}
            </ul>
            <input ref={file} id="e-file" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => files(e.target.files)} />
            <label className="chk"><input id="e-auto" type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Quitar el fondo al subir</label>
            <p className="mut">Hasta 8. Recortado, el producto queda parado sobre la línea y se refleja. Funciona mejor con el fondo liso, de un color distinto al del producto.</p>
            <label htmlFor="e-model">Modelo 3D<select id="e-model" value={MODELOS.some((m) => f.model === `modelos/${m}.glb`) || !f.model ? f.model : 'url'} onChange={(e) => put({ model: e.target.value === 'url' ? 'https://' : e.target.value })}><option value="">Sin 3D</option>{MODELOS.map((m) => <option key={m} value={`modelos/${m}.glb`}>{m[0].toUpperCase() + m.slice(1)}</option>)}<option value="url">Desde un enlace</option></select></label>
            {f.model && !f.model.startsWith('modelos/') && inp('model', 'Enlace al archivo .glb', { type: 'url' })}</fieldset>

          <fieldset className="box"><legend>Ficha técnica</legend>
            {f.specs.map((s: [string, string], i: number) => <div className="f2x" key={i}><input id={'sk' + i} aria-label="Dato" placeholder="Batería" value={s[0]} onChange={(e) => put({ specs: f.specs.map((x: string[], k: number) => (k === i ? [e.target.value, x[1]] : x)) })} /><input id={'sv' + i} aria-label="Valor" placeholder="30 horas" value={s[1]} onChange={(e) => put({ specs: f.specs.map((x: string[], k: number) => (k === i ? [x[0], e.target.value] : x)) })} /><button type="button" className="ico" onClick={() => put({ specs: f.specs.filter((_: unknown, k: number) => k !== i) })} aria-label="Quitar dato"><Icon name="close" size={20} /></button></div>)}
            <button type="button" className="b" onClick={() => put({ specs: [...f.specs, ['', '']] })}><Icon name="plus" size={18} />Agregar dato</button></fieldset>

          <fieldset className="box"><legend>Colores</legend>
            {f.colors.map((c: { name: string; hex: string }, i: number) => <div className="f2x col" key={i}><input id={'ch' + i} type="color" aria-label="Color" value={c.hex} onChange={(e) => put({ colors: f.colors.map((x: object, k: number) => (k === i ? { ...x, hex: e.target.value } : x)) })} /><input id={'cn' + i} aria-label="Nombre del color" placeholder="Negro" value={c.name} onChange={(e) => put({ colors: f.colors.map((x: object, k: number) => (k === i ? { ...x, name: e.target.value } : x)) })} /><button type="button" className="ico" onClick={() => put({ colors: f.colors.filter((_: unknown, k: number) => k !== i) })} aria-label="Quitar color"><Icon name="close" size={20} /></button></div>)}
            <button type="button" className="b" onClick={() => put({ colors: [...f.colors, { name: '', hex: '#141414' }] })}><Icon name="plus" size={18} />Agregar color</button></fieldset>
        </div>

        <div className="s4 stack">
          <fieldset className="box"><legend>Precio y stock</legend>
            {nume('price', 'Precio de venta')}{nume('oldPrice', 'Precio anterior', 'Si lo completás, se muestra el descuento.')}{nume('cost', 'Lo que te cuesta', 'Solo lo ves vos. Sirve para calcular la ganancia.')}
            {n('price') > 0 && n('cost') > 0 && <p className={'gain' + (gan < 0 ? ' neg' : '')}>Ganás <strong>{money(gan)}</strong> por unidad, {Math.round((gan / n('price')) * 100)} % de margen</p>}
            {nume('stock', 'Unidades en stock')}</fieldset>
          <fieldset className="box"><legend>Dónde aparece</legend>
            <label className="chk"><input id="e-active" type="checkbox" checked={f.active} onChange={(e) => put({ active: e.target.checked })} />A la venta en la web</label>
            <label className="chk"><input id="e-feat" type="checkbox" checked={f.featured} onChange={(e) => put({ featured: e.target.checked })} />Destacado</label></fieldset>
          <div className="box prev" inert><h2>Así se ve</h2><Stand p={vista} eager /></div>
        </div>
      </div>
    </form>
  );
}
