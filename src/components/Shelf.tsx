import { useEffect, useRef, useState, type ReactNode } from 'react';
import { reduced, useVisto } from '../lib/hooks';

/** Un estante: el nombre a la izquierda y los productos en fila. Si no entran, se desliza. */
export default function Shelf({ title, link, n, children }: { title: string; link?: string; n: number; children: ReactNode }) {
  const t = useRef<HTMLDivElement>(null), [caja, visto] = useVisto<HTMLElement>('0px 0px -8% 0px'), [m, setM] = useState({ a: false, b: false });
  useEffect(() => {
    const e = t.current!, f = () => setM({ a: e.scrollLeft > 4, b: e.scrollLeft < e.scrollWidth - e.clientWidth - 4 });
    f(); const ro = new ResizeObserver(f); ro.observe(e); e.addEventListener('scroll', f, { passive: true });
    return () => { ro.disconnect(); e.removeEventListener('scroll', f); };
  }, [n]);
  const mv = (d: number) => t.current!.scrollBy({ left: d * t.current!.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  return (
    <section ref={caja} className={'shelf' + (visto ? ' vio' : '')}>
      <header><h2>{link ? <a href={link}>{title}</a> : title}</h2>{(m.a || m.b) && <span className="mv"><button onClick={() => mv(-1)} disabled={!m.a} aria-label={title + ', anteriores'}>←</button><button onClick={() => mv(1)} disabled={!m.b} aria-label={title + ', siguientes'}>→</button></span>}</header>
      <div className="row" ref={t} tabIndex={0} aria-label={title}>{children}</div>
    </section>
  );
}
