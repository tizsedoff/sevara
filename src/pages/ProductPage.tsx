import { useEffect, useMemo, useRef, useState } from 'react';
import { Stepper } from '../components/Cart';
import End from '../components/End';
import { line } from '../components/Line';
import Palabras from '../components/Palabras';
import Photo from '../components/Photo';
import Shelf from '../components/Shelf';
import Stand from '../components/Stand';
import Sumar from '../components/Sumar';
import { money, off, wa } from '../lib/format';
import { reduced } from '../lib/hooks';
import { onLine, ordered } from '../lib/order';
import { seo } from '../lib/seo';
import { href, useRoute } from '../store/router';
import { show, toast, track, useShop } from '../store/shop';

export default function ProductPage() {
  const { site: s, cart } = useShop(), site = s!, { id } = useRoute(), p = site.products.find((x) => x.id === id);
  const items = useMemo(() => onLine(site), [site]), todos = useMemo(() => ordered(site), [site]), k = items.findIndex((x) => x.id === id), n = todos.findIndex((x) => x.id === id);
  const [color, setColor] = useState(0), [qty, setQty] = useState(1), caja = useRef<HTMLDivElement>(null), [baja, setBaja] = useState(false), [cierre, setCierre] = useState(false);
  useEffect(() => {
    setColor(0); setQty(1);
    if (!p) return;
    if (k >= 0) line.go({ zoom: 1, at: k, item: true });
    track('interes'); track('ficha', p.id);
    const volver = seo(p.name, p.description, p);
    return () => { line.paint(p.id, null); volver(); };
  }, [id, k]);
  // cuando el botón de compra sale de pantalla, queda uno fijo abajo
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setBaja(!e.isIntersecting && e.boundingClientRect.top < 0)); if (caja.current) io.observe(caja.current);
    const pie = new IntersectionObserver(([e]) => setCierre(e.isIntersecting)), fin = document.querySelector('.end'); if (fin) pie.observe(fin);
    return () => { io.disconnect(); pie.disconnect(); };
  }, [id]);
  useEffect(() => { if (p) line.paint(p.id, color > 0 ? p.colors[color]?.hex : null); }, [color, id]);
  if (!p) return <main className="cat"><p className="big none">Ese producto ya no está. <a href={href('catalogo')}>Ver el catálogo</a>.</p></main>;
  const cat = site.categories.find((c) => c.id === p.category), mio = cart.filter((l) => l.id === p.id).reduce((a, l) => a + l.qty, 0), libre = p.stock - mio;
  const mas = todos.filter((x) => x.category === p.category && x.id !== p.id), sumado = () => { setQty(1); setTimeout(() => show('cart'), reduced() ? 0 : 800); };
  const fotos = !p.model || p.images.length > 2 ? p.images : [], ant = todos[(n - 1 + todos.length) % todos.length], sig = todos[(n + 1) % todos.length];
  const compartir = async () => {
    const d = { title: p.name, text: `${p.name}, ${money(p.price)}`, url: location.href };
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(d); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(d.url); toast('Enlace copiado'); } catch { toast('No se pudo copiar'); }
  };
  return (
    <>
      <main className={'item' + (k < 0 ? ' flat' : '')}>
        <div className="item-s">{k < 0 && <Photo src={p.images[0]} alt={p.name} eager />}{k >= 0 && p.model && <span className="spin"><button onClick={() => line.nudge(-0.09)} aria-label="Girar a la izquierda">←</button>Girá<button onClick={() => line.nudge(0.09)} aria-label="Girar a la derecha">→</button></span>}</div>
        <div className="item-i">
          <h1 key={p.id}><Palabras t={p.name} /></h1>
          <p className="price">{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</p>
          <p>{p.description}</p>
          {p.colors.length > 1 && <fieldset><legend className="vh">Color</legend>{p.colors.map((c, i) => <label key={c.name}><input type="radio" name="c" checked={i === color} onChange={() => setColor(i)} /><i style={{ background: c.hex }} />{c.name}</label>)}</fieldset>}
          <div className="buy" ref={caja}>{libre > 0 ? <><Stepper value={qty} max={libre} label={p.name} onChange={(x) => setQty(Math.max(1, x))} /><Sumar p={p} qty={qty} color={p.colors[color]?.name || ''} luego={sumado} /></>
            : p.stock ? <button className="act" onClick={() => show('cart')}>Ya tenés todo el stock en tu pedido</button>
            : site.settings.whatsapp ? <a className="act" href={wa(site.settings.whatsapp, `Hola, ¿cuándo vuelve a entrar ${p.name}?`)} target="_blank" rel="noopener">Preguntar cuándo entra</a> : <button className="act" disabled>Sin stock</button>}</div>
          {libre > 0 && <p className="nota">No pagás nada ahora. Te confirmamos stock y envío por WhatsApp.</p>}
          <dl>{p.specs.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}<div><dt>Stock</dt><dd>{p.stock > 5 ? 'Disponible' : p.stock ? `Quedan ${p.stock}` : 'Sin stock'}</dd></div>{p.sku && <div><dt>Código</dt><dd>{p.sku}</dd></div>}</dl>
          {fotos.length > 1 && <div className="fotos">{fotos.slice(k < 0 ? 1 : 0).map((f) => <Photo key={f} src={f} />)}</div>}
          <p className="lks">{cat && <a href={href('catalogo', cat.id)}>Todo {cat.name.toLowerCase()}</a>}{site.settings.whatsapp && <a href={wa(site.settings.whatsapp, `Hola, quería consultar por ${p.name}.`)} target="_blank" rel="noopener">Consultar</a>}<button onClick={compartir}>Compartir</button></p>
        </div>
        {todos.length > 2 && <nav className="next" aria-label="Seguir por la línea"><a href={href('producto', ant.id)}>← {ant.name}</a><a href={href('producto', sig.id)}>{sig.name} →</a></nav>}
      </main>
      {mas.length > 1 && <div className="piso"><Shelf title={cat ? 'Más de ' + cat.name.toLowerCase() : 'Más productos'} link={cat && href('catalogo', cat.id)} n={mas.length}>{mas.map((x) => <Stand key={x.id} p={x} />)}</Shelf></div>}
      {libre > 0 && <aside className={'fija compra' + (baja && !cierre ? ' on' : '')} inert={!baja || cierre} aria-label="Comprar"><p><span>{p.name}</span><strong>{money(p.price)}</strong></p><Sumar p={p} qty={qty} color={p.colors[color]?.name || ''} luego={sumado} className="act oro" /></aside>}
      <End />
    </>
  );
}
