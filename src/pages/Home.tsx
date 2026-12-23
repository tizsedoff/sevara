import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import End from '../components/End';
import { line } from '../components/Line';
import { money, off, junto } from '../lib/format';
import { onLine } from '../lib/order';
import { href } from '../store/router';
import { add, useShop } from '../store/shop';

const S = 'M66 22C40 14 30 34 50 46s10 38-18 32';
const cl = (k: number) => Math.min(1, Math.max(0, k)), ease = (k: number) => k * k * (3 - 2 * k);
const paso = () => innerHeight * 0.8;

export default function Home() {
  const site = useShop().site!, { settings, categories } = site;
  const items = useMemo(() => onLine(site), [site]), N = items.length;
  const [i, setI] = useState(-1), map = useRef<SVGSVGElement>(null);

  // el scroll es el recorrido: primero baja a la línea, después camina y al final vuelve a alejarse
  useEffect(() => {
    if (!N) { line.go({ zoom: 0, at: 0, item: false }); document.documentElement.dataset.ground = 'black'; return; }
    const f = () => {
      const p = scrollY / paso(), q = Math.max(0, Math.min(N - 1, p - 1)), k = Math.floor(q);
      const at = k + ease(cl((q - k - 0.22) / 0.56)); // se detiene un momento en cada producto
      const zoom = p < N + 0.1 ? cl((p - 0.06) / 0.8) : 1 - cl((p - N - 0.1) / 0.8);
      line.go({ zoom, at, item: false });
      const lejos = p < 0.5 || p > N + 0.45;
      setI(lejos ? -1 : Math.round(at));
      document.documentElement.dataset.ground = lejos ? 'black' : 'gold';
    };
    f(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f);
    return () => { removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, [N]);

  const saltar = (n: number) => scrollTo({ top: (n + 1) * paso(), behavior: Math.abs(n - i) > 5 ? 'auto' : 'smooth' });
  const tocar = (e: MouseEvent) => {
    const path = map.current!.querySelector('path')!, L = path.getTotalLength(), r = map.current!.getBoundingClientRect(), x = 26 + ((e.clientX - r.left) / r.width) * 48, y = 14 + ((e.clientY - r.top) / r.height) * 72;
    let b = 0, m = 1e9; for (let n = 0; n < N; n++) { const q = path.getPointAtLength((L * n) / Math.max(1, N - 1)), d = Math.hypot(q.x - x, q.y - y); if (d < m) { m = d; b = n; } } saltar(b);
  };
  const p = items[i], cat = p && categories.find((c) => c.id === p.category), del = p ? items.filter((x) => x.category === p.category) : [];
  return (
    <>
      <main className="home" style={{ height: N ? `calc(${(N + 1.1) * 80}svh + 100svh)` : '100svh' }}>
        <div className={'far' + (p ? ' gone' : '')} inert={!!p}>{N ? <><h1>{settings.heroTitle}</h1><p>{settings.heroText}</p></> : <><h1>Estamos preparando el catálogo</h1><p>Mientras tanto, contanos qué estás buscando.</p></>}</div>
        {p && (
          <div className="near">
            <div key={p.id} className="cap" aria-live="polite">
              <h2><a href={href('producto', p.id)}>{junto(p.name)}</a></h2>
              <p><span>{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</span>{p.stock ? <button className="act" onClick={() => add(p)}>Sumar al pedido</button> : <em>Sin stock</em>}<a className="lk" href={href('producto', p.id)}>Ver en detalle</a></p>
            </div>
            <div className="map">
              <svg ref={map} viewBox="26 14 48 72" onClick={tocar} role="img" aria-label={`Producto ${i + 1} de ${N}`}><path d={S} /><path d={S} pathLength={1} className="on" style={{ strokeDashoffset: 1 - (N > 1 ? i / (N - 1) : 1) }} /></svg>
              <p>{cat?.name}<span>{del.indexOf(p) + 1} de {del.length}</span></p>
            </div>
          </div>
        )}
      </main>
      <End />
    </>
  );
}
