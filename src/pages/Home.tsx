import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import Bar from '../components/Bar';
import End, { Pasos, pedir } from '../components/End';
import { line } from '../components/Line';
import Palabras from '../components/Palabras';
import Shelf from '../components/Shelf';
import Stand from '../components/Stand';
import Sumar from '../components/Sumar';
import { money, off, wa } from '../lib/format';
import { reduced } from '../lib/hooks';
import { onLine, ordered } from '../lib/order';
import { href } from '../store/router';
import { count, show, useShop } from '../store/shop';
import type { Product } from '../types';

const S = 'M66 22C40 14 30 34 50 46s10 38-18 32';
const cl = (k: number) => Math.min(1, Math.max(0, k)), ease = (k: number) => k * k * (3 - 2 * k);
const paso = () => innerHeight * 0.8;

export default function Home() {
  const { site: s, cart } = useShop(), site = s!, { settings, categories } = site;
  const items = useMemo(() => onLine(site), [site]), N = items.length;
  const rebajas = useMemo(() => ordered(site).filter((p) => off(p) > 0 && p.stock), [site]);
  const [i, setI] = useState(-1), [fin, setFin] = useState(false), [solo, setSolo] = useState(false), [abajo, setAbajo] = useState(false), [girado, setGirado] = useState(false), [senal, setSenal] = useState<Product | null>(null), cuadro = useRef(0), map = useRef<SVGSVGElement>(null), piso = useRef<HTMLDivElement>(null);

  // el scroll es el recorrido: primero baja a la línea, después camina y al final vuelve a alejarse
  useEffect(() => {
    if (!N) { line.go({ zoom: 0, at: 0 }); document.documentElement.dataset.ground = 'black'; return; }
    const f = () => {
      const p = scrollY / paso(), q = Math.max(0, Math.min(N - 1, p - 1)), k = Math.floor(q);
      const at = k + ease(cl((q - k - 0.22) / 0.56)); // se detiene un momento en cada producto
      const zoom = p < N + 0.1 ? cl((p - 0.06) / 0.8) : 1 - cl((p - N - 0.1) / 0.8);
      line.go({ zoom, at });
      const lejos = p < 0.5 || p > N + 0.45;
      setI(lejos ? -1 : Math.round(at)); setFin(p > N / 2); setAbajo(p > N + 1.25); line.pausa(scrollY > document.querySelector<HTMLElement>('.home')!.offsetHeight + 40);
      const b = piso.current?.getBoundingClientRect(), dorado = !!b && b.top < 40 && b.bottom > 40; // el encabezado está sobre el piso dorado
      document.documentElement.dataset.ground = lejos && !dorado ? 'black' : 'gold';
    };
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, [N]);

  // recorrido automático: camina solo por la línea hasta que la persona toca algo
  const frenar = () => { cancelAnimationFrame(cuadro.current); setSolo(false); };
  const recorrer = () => {
    if (reduced()) return saltar(0);
    let y = scrollY, antes = 0; setSolo(true);
    const f = (t: number) => {
      const dt = Math.min(0.05, (t - antes) / 1000 || 0); antes = t; y += (paso() * dt) / (y < paso() ? 1.3 : 2.1);
      scrollTo(0, y);
      if (y < (N + 0.9) * paso()) cuadro.current = requestAnimationFrame(f); else frenar();
    };
    cuadro.current = requestAnimationFrame(f);
  };
  useEffect(() => {
    if (!solo) return;
    const e = ['pointerdown', 'wheel', 'touchstart', 'keydown'] as const; e.forEach((x) => addEventListener(x, frenar, { passive: true }));
    return () => { e.forEach((x) => removeEventListener(x, frenar)); };
  }, [solo]);
  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);

  useEffect(() => { line.alGirar = () => setGirado(true); line.alSenalar = setSenal; return () => { line.alGirar = line.alSenalar = () => {}; }; }, []);
  // con las flechas también se camina
  const aca = useRef(i); aca.current = i;
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, n = aca.current + d;
      if (!d || e.altKey || e.metaKey || e.ctrlKey || (e.target as Element).closest('input,textarea,select,[role="dialog"],.row') || scrollY > (N + 1) * paso()) return;
      e.preventDefault(); if (n < 0) scrollTo({ top: 0, behavior: 'smooth' }); else if (n < N) saltar(n);
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, [N]);

  const saltar = (n: number) => scrollTo({ top: (n + 1) * paso(), behavior: Math.abs(n - i) > 5 ? 'auto' : 'smooth' });
  const tocar = (e: MouseEvent) => {
    const path = map.current!.querySelector('path')!, L = path.getTotalLength(), r = map.current!.getBoundingClientRect(), x = 26 + ((e.clientX - r.left) / r.width) * 48, y = 14 + ((e.clientY - r.top) / r.height) * 72;
    let b = 0, m = 1e9; for (let n = 0; n < N; n++) { const q = path.getPointAtLength((L * n) / Math.max(1, N - 1)), d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; b = n; } } saltar(b);
  };
  /** El texto bajo el título; al señalar un producto de la línea, en su lugar dice cuál es. */
  const pie = (t: string) => <p className={'pie' + (senal ? ' con' : '')}>{t}{senal && <span key={senal.id} aria-hidden="true"><b>{senal.name}</b>{money(senal.price)}</span>}</p>;
  const p = items[i], cat = p && categories.find((c) => c.id === p.category), del = p ? items.filter((x) => x.category === p.category) : [];
  return (
    <>
      <main className="home" style={{ height: N ? `calc(${(N + 1.1) * 80}svh + 100svh)` : '100svh' }}>
        <div className={'far' + (p ? ' gone' : '')} inert={!!p}>
          {!N ? <><h1><Palabras t="Estamos preparando el catálogo" /></h1><p>Mientras tanto, contanos qué estás buscando.</p>
            <div className="ctas"><button className="act oro" onClick={pedir}>Decinos qué buscás</button>{settings.whatsapp && <a className="act hueco" href={wa(settings.whatsapp, 'Hola')} target="_blank" rel="noopener">WhatsApp</a>}</div></>
          : fin && !p ? <><h2 className="big"><Palabras t="Esa es toda la línea. ¿Qué te llevás?" /></h2>{pie(count(cart) ? `Tenés ${count(cart)} ${count(cart) === 1 ? 'producto' : 'productos'} en tu pedido.` : 'Elegí con calma: en la web no se paga nada.')}
            <div className="ctas">{count(cart) ? <><button className="act oro" onClick={() => show('cart')}>Terminar pedido</button><a className="act hueco" href={href('catalogo')}>Ver el catálogo</a></> : <><a className="act oro" href={href('catalogo')}>Ver el catálogo</a><button className="act hueco" onClick={pedir}>Pedir otra cosa</button></>}</div></>
          : <><h1><Palabras t={settings.heroTitle} /></h1>{pie(settings.heroText)}
            <div className="ctas"><a className="act oro" href={href('catalogo')}>Ver el catálogo</a>{N > 2 && <button className="act hueco" onClick={recorrer}>Recorrer la línea</button>}</div></>}
        </div>
        {p && (
          <div className="near">
            {p.model && !girado && i < 2 && <p className="giralo" aria-hidden="true">Arrastralo para girarlo</p>}
            <div key={p.id} className="cap" aria-live="polite">
              <h2><a href={href('producto', p.id)}><Palabras t={p.name} /></a></h2>
              <p><span>{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</span>{p.stock ? <Sumar p={p} /> : <em>Sin stock</em>}<a className="lk" href={href('producto', p.id)}>Ver en detalle</a></p>
            </div>
            <div className="map">
              <svg ref={map} viewBox="26 14 48 72" onClick={tocar} role="img" aria-label={`Producto ${i + 1} de ${N}`}><path d={S} /><path d={S} pathLength={1} className="on" style={{ strokeDashoffset: 1 - (N > 1 ? Math.max(0.03, i / (N - 1)) : 1) }} /></svg>
              <p>{cat?.name}<span>{del.indexOf(p) + 1} de {del.length}</span></p>
            </div>
          </div>
        )}
      </main>
      {N > 0 && <div className="piso" ref={piso}>
        {rebajas.length > 2 && <Shelf title="Rebajados" n={rebajas.length}>{rebajas.map((x) => <Stand key={x.id} p={x} />)}</Shelf>}
        <Pasos />
      </div>}
      <Bar si={abajo} />
      <End />
    </>
  );
}
