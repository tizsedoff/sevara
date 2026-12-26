import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { money, off, wa } from '../lib/format';
import { useMedia } from '../lib/hooks';
import { show, toast, track, useShop } from '../store/shop';
import type { Product } from '../types';
import { Stepper } from './Cart';
import Palabras from './Palabras';
import Photo from './Photo';
import Sumar from './Sumar';

/** Un producto abierto arriba de su categoría: la foto parada en la línea, la compra y los datos. */
export default function Ficha({ p, alBajar }: { p: Product; alBajar(si: boolean): void }) {
  const { site, cart } = useShop(), { whatsapp } = site!.settings;
  const [color, setColor] = useState(0), [qty, setQty] = useState(1), [foto, setFoto] = useState(0), [baja, setBaja] = useState(false);
  // si viene de una tarjeta, la foto ya viaja hasta acá; si no, cae sobre la línea
  const [cae] = useState(() => document.documentElement.dataset.vt !== 'foto');
  const caja = useRef<HTMLDivElement>(null), raiz = useRef<HTMLElement>(null), ancha = useMedia('(min-width: 1100px)');
  useEffect(() => { track('interes'); track('ficha', p.id); }, [p.id]);
  // cuando el botón de compra sale de pantalla pero la ficha sigue a la vista, queda uno fijo abajo
  useEffect(() => {
    let boton = true, ficha = true;
    const f = () => { const si = !boton && ficha; setBaja(si); alBajar(si); };
    const a = new IntersectionObserver(([e]) => { boton = e.isIntersecting || e.boundingClientRect.top > 0; f(); }), b = new IntersectionObserver(([e]) => { ficha = e.isIntersecting; f(); }, { rootMargin: '-38% 0px 0px 0px' });
    a.observe(caja.current!); b.observe(raiz.current!);
    return () => { a.disconnect(); b.disconnect(); alBajar(false); };
  }, []);
  const libre = p.stock - cart.filter((l) => l.id === p.id).reduce((a, l) => a + l.qty, 0), tono = p.colors[color]?.name || '', sumado = () => setQty(1);
  // un toque acerca la foto y moverse la recorre; sin acercar, deslizar pasa a la siguiente
  const [lupa, setLupa] = useState(false), toque = useRef({ x: 0, y: 0, on: false }), total = p.images.length;
  const apuntar = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(), k = (v: number) => Math.min(100, Math.max(0, v * 100)); e.currentTarget.style.setProperty('--ox', k((e.clientX - r.left) / r.width) + '%'); e.currentTarget.style.setProperty('--oy', k((e.clientY - r.top) / r.height) + '%'); };
  const visor = p.images[0] ? {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { toque.current = { x: e.clientX, y: e.clientY, on: true }; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (lupa) apuntar(e); },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const t = toque.current, dx = e.clientX - t.x; if (!t.on) return; t.on = false;
      if (Math.abs(dx) < 8 && Math.abs(e.clientY - t.y) < 8) { apuntar(e); setLupa(!lupa); } else if (!lupa && total > 1 && Math.abs(dx) > 40) setFoto((foto + (dx < 0 ? 1 : total - 1)) % total);
    },
    onPointerLeave: (e: PointerEvent<HTMLElement>) => { if (e.pointerType === 'mouse') setLupa(false); },
  } : {};
  const compartir = async () => {
    const d = { title: p.name, text: `${p.name}, ${money(p.price)}`, url: location.href };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(d); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(d.url); toast('Enlace copiado'); } catch { toast('No se pudo copiar'); }
  };
  const datos = <dl>{p.specs.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}<div><dt>Stock</dt><dd>{p.stock > 5 ? 'Disponible' : p.stock ? `Quedan ${p.stock}` : 'Sin stock'}</dd></div>{p.sku && <div><dt>Código</dt><dd>{p.sku}</dd></div>}</dl>;
  return (
    <section className={'ficha' + (cae ? ' cae' : '')} ref={raiz} aria-labelledby="ficha-t">
      <div className="ficha-f">
        <div className={'ficha-p' + (lupa ? ' lupa' : '')} {...visor}><Photo key={foto} src={p.images[foto]} alt={p.name} eager /></div>
        <div className={'ficha-r' + (lupa ? ' lejos' : '')} aria-hidden="true"><i><Photo key={foto} src={p.images[foto]} eager /></i></div>
        {p.images.length > 1 && <div className="ficha-m" role="group" aria-label="Fotos">{p.images.map((f, i) => <button key={f} type="button" aria-pressed={i === foto} aria-label={`Foto ${i + 1} de ${p.images.length}`} onClick={() => { setFoto(i); setLupa(false); }}><Photo src={f} /></button>)}</div>}
      </div>
      <div className="ficha-i">
        <h1 id="ficha-t"><Palabras t={p.name} /></h1>
        <p className="price">{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</p>
        {p.description && <p>{p.description}</p>}
        {p.colors.length > 1 && <fieldset><legend className="vh">Color</legend>{p.colors.map((c, i) => <label key={c.name}><input type="radio" name="c" checked={i === color} onChange={() => setColor(i)} /><i style={{ background: c.hex }} />{c.name}</label>)}</fieldset>}
        <div className="buy" ref={caja}>{libre > 0 ? <><Stepper value={qty} max={libre} label={p.name} onChange={(x) => setQty(Math.max(1, x))} /><Sumar p={p} qty={qty} color={tono} luego={sumado} /></>
          : p.stock ? <button className="act" onClick={() => show('cart')}>Ya tenés todo el stock en tu pedido</button>
          : whatsapp ? <a className="act" href={wa(whatsapp, `Hola, ¿cuándo vuelve a entrar ${p.name}?`)} target="_blank" rel="noopener">Preguntar cuándo entra</a> : <button className="act" disabled>Sin stock</button>}</div>
        {libre > 0 && <p className="nota">No pagás nada ahora. Te confirmamos stock y envío por WhatsApp.</p>}
        <p className="lks">{whatsapp && <a href={wa(whatsapp, `Hola, quería consultar por ${p.name}.`)} target="_blank" rel="noopener">Consultar</a>}<button type="button" onClick={compartir}>Compartir</button></p>
      </div>
      {ancha ? datos : <details className="ficha-d"><summary>Características</summary>{datos}</details>}
      {libre > 0 && <aside className={'fija compra' + (baja ? ' on' : '')} inert={!baja} aria-label="Comprar"><p><span>{p.name}</span><strong>{money(p.price)}</strong></p><Sumar p={p} qty={qty} color={tono} luego={sumado} className="act oro" /></aside>}
    </section>
  );
}
