import { useEffect, useRef, useState } from 'react';
import type { createLine, Goal, Stop } from '../three/line';
import { conIntro, terminar, abrir } from '../lib/intro';
import { href, go } from '../store/router';
import type { Category, Product } from '../types';

type Scene = ReturnType<typeof createLine>;
let scene: Scene | null = null;
let goal: Goal = { zoom: 0, at: 0 };
/** Las páginas le dicen a la escena dónde pararse; la escena sigue viva entre una y otra. */
export const line = {
  go(g: Goal) { goal = g; scene?.go(g); },
  /** La portada lo usa para dejar de explicar que el producto se puede girar. */
  alGirar: () => {},
  /** Qué producto está señalando el puntero: la portada escribe el nombre al lado del título. */
  alSenalar: (_: Product | null) => {},
  salta: (id: string) => scene?.salta(id),
  /** Tapada por otra sección no se dibuja: no gasta batería. */
  pausa: (si: boolean) => scene?.pausa(si),
};

export default function Line({ items, cats, shown }: { items: Product[]; cats: Category[]; shown: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), labels = useRef<Record<string, HTMLElement>>({});
  const [ready, setReady] = useState(false), [fail, setFail] = useState(false);
  useEffect(() => {
    let off = false;
    const stops: Stop[] = items.map((p) => ({ id: p.id, model: p.model, photo: p.images[0] || '', cat: p.category }));
    import('../three/line').then((m) => {
      if (off || !canvas.current) return;
      try {
        const intro = conIntro();
        scene = m.createLine(canvas.current, stops, labels.current, {
          ready: () => { setReady(true); if (intro) abrir(scene!.abrir); },
          hover: (i) => line.alSenalar(items[i] ?? null), pick: (i) => go(href('producto', items[i].id)), abierta: terminar, girar: () => line.alGirar(),
        }, intro);
        if (intro) document.documentElement.style.setProperty('--trazo', String(scene.ancho));
        scene.go(goal);
      } catch { terminar(); setFail(true); }
    }).catch(() => { if (!off) { terminar(); setFail(true); } });
    return () => { off = true; scene?.dispose(); scene = null; };
  }, [items.map((p) => p.id + p.model).join()]);
  return (
    <div className={'line' + (shown ? '' : ' off') + (ready ? ' ready' : '')}>
      <canvas ref={canvas} aria-hidden="true" />
      <nav className="line-cats" aria-label="Categorías">
        {cats.filter((c) => items.some((x) => x.category === c.id)).map((c) => <a key={c.id} ref={(e) => { if (e) labels.current[c.id] = e; }} href={href('catalogo', c.id)} onPointerEnter={() => scene?.resaltar(c.id)} onPointerLeave={() => scene?.resaltar(null)} onFocus={() => scene?.resaltar(c.id)} onBlur={() => scene?.resaltar(null)}>{c.name}</a>)}
      </nav>
      {fail && <p className="line-tip">Tu navegador no puede mostrar el 3D. <a href={href('catalogo')}>Ver el catálogo</a></p>}
    </div>
  );
}
