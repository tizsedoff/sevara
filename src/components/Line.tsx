import { useEffect, useRef, useState } from 'react';
import type { createLine, Goal, Stop } from '../three/line';
import { money } from '../lib/format';
import { conIntro, terminar, abrir } from '../lib/intro';
import { href, go } from '../store/router';
import type { Category, Product } from '../types';

type Scene = ReturnType<typeof createLine>;
let scene: Scene | null = null;
let goal: Goal = { zoom: 0, at: 0, item: false };
/** Las páginas le dicen a la escena dónde pararse; la escena sigue viva entre una y otra. */
export const line = {
  go(g: Goal, from?: Goal) { goal = g; if (from) scene?.go(from, true); scene?.go(g); },
  paint: (id: string, hex: string | null) => scene?.paint(id, hex),
  nudge: (d: number) => scene?.nudge(d),
  salta: (id: string) => scene?.salta(id),
};

export default function Line({ items, cats, shown }: { items: Product[]; cats: Category[]; shown: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<Record<string, HTMLElement>>({});
  const [ready, setReady] = useState(false), [hover, setHover] = useState(-1), [fail, setFail] = useState(false);
  useEffect(() => {
    let off = false;
    const stops: Stop[] = items.map((p) => ({ id: p.id, model: p.model, photo: p.images[0] || '', cat: p.category }));
    import('../three/line').then((m) => {
      if (off || !canvas.current) return;
      try {
        const intro = conIntro();
        scene = m.createLine(canvas.current, stops, labels.current, {
          ready: () => { setReady(true); if (intro) abrir(scene!.abrir); },
          hover: setHover, pick: (i) => go(href('producto', items[i].id)), abierta: terminar,
        }, intro);
        if (intro) document.documentElement.style.setProperty('--trazo', String(scene.ancho));
        scene.go(goal);
      } catch { terminar(); setFail(true); }
    }).catch(() => { if (!off) { terminar(); setFail(true); } });
    return () => { off = true; scene?.dispose(); scene = null; };
  }, [items.map((p) => p.id + p.model).join()]);
  const p = items[hover];
  return (
    <div className={'line' + (shown ? '' : ' off') + (ready ? ' ready' : '')}>
      <canvas ref={canvas} aria-hidden="true" />
      <nav className="line-cats" aria-label="Categorías">
        {cats.filter((c) => items.some((x) => x.category === c.id)).map((c) => <a key={c.id} ref={(e) => { if (e) labels.current[c.id] = e; }} href={href('catalogo', c.id)}>{c.name}</a>)}
      </nav>
      {p && <p className="line-tip">{p.name}<span>{money(p.price)}</span></p>}
      {fail && <p className="line-tip">Tu navegador no puede mostrar el 3D. <a href={href('catalogo')}>Ver el catálogo</a></p>}
    </div>
  );
}
