import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { dayLabel, int, money, short } from '../lib/format';
import { reduced, useVisto } from '../lib/hooks';
import type { Metrics } from '../types';

export type Serie = 'ventas' | 'pedidos' | 'visitas';

/** Escala redonda: 0, 250, 500… en vez de 0, 237, 474. */
function ticks(max: number) {
  const raw = Math.max(max, 1) / 4, e = 10 ** Math.floor(Math.log10(raw)), f = raw / e, s = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e);
  return Array.from({ length: Math.ceil(max / s) + 1 }, (_, i) => i * s);
}

/** Las curvas no se redibujan: cada punto viaja de su valor viejo al nuevo. */
function useViaje(meta: number[]) {
  const [v, setV] = useState(() => (reduced() ? meta : meta.map(() => 0))), de = useRef(v), k = meta.join();
  useEffect(() => {
    if (reduced()) { de.current = meta; setV(meta); return; }
    const a = meta.map((_, i) => de.current[Math.round((i / Math.max(1, meta.length - 1)) * (de.current.length - 1))] ?? 0), t0 = performance.now(); let id = 0;
    const f = (t: number) => { const q = Math.min(1, (t - t0) / 720), n = meta.map((m, i) => { const p = Math.min(1, Math.max(0, q * 1.5 - (i / meta.length) * 0.5)), e = 1 - (1 - p) ** 4; return a[i] + (m - a[i]) * e; }); de.current = n; setV(n); if (q < 1) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [k]);
  return v.length === meta.length ? v : meta;
}

/** Tendencia mínima para cada número del resumen. */
export function Spark({ v }: { v: number[] }) {
  const m = Math.max(...v); if (!m) return null;
  const y = (n: number) => (22 - (n / m) * 20).toFixed(1), d = v.map((n, i) => (i ? 'L' : 'M') + ((i / Math.max(1, v.length - 1)) * 100).toFixed(1) + ' ' + y(n)).join('');
  return <svg className="spark" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d={d} pathLength={1} /></svg>;
}

export function TimeChart({ m, k }: { m: Metrics; k: Serie }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(700), [at, setAt] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const H = w < 520 ? 230 : 290, L = 46, R = 8, T = 14, B = 28, n = m.serie.length;
  const t = ticks(Math.max(1, ...m.serie.map((d) => Math.max(d[k], d.prev[k])))), top = t[t.length - 1] || 1;
  const x = (i: number) => L + (i * (w - L - R)) / Math.max(1, n - 1), y = (v: number) => T + (1 - v / top) * (H - T - B);
  // se anima la altura (0 a 1), así también acompaña el cambio de escala
  const va = useViaje(m.serie.map((s) => s[k] / top)), vp = useViaje(m.serie.map((s) => s.prev[k] / top));
  const line = (v: number[]) => v.map((n, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(n * top).toFixed(1)).join('');
  const act = line(va), ant = line(vp);
  const paso = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((w - L) / 84))));
  const fmt = (v: number) => (k === 'ventas' ? money(v) : int(v));
  const move = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); setAt(Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left - L) / (w - L - R)) * (n - 1))))); };
  const d = at === null ? null : m.serie[at];
  return (
    <div className="chart" ref={box} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
      <svg width={w} height={H} role="img" aria-label={`${k} por día, últimos ${m.days} días`}>
        <defs><linearGradient id="tinta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--a-gold)', stopOpacity: 0.3 }} /><stop offset="1" style={{ stopColor: 'var(--a-gold)', stopOpacity: 0 }} /></linearGradient></defs>
        {t.map((v) => <g key={v}><line x1={L} x2={w - R} y1={y(v)} y2={y(v)} className="grid" /><text x={L - 8} y={y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
        {m.serie.map((s, i) => (n - 1 - i) % paso === 0 && <text key={s.day} x={x(i)} y={H - 8} textAnchor={i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}>{dayLabel(s.day)}</text>)}
        <g>
          <path d={`${act}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="url(#tinta)" />
          <path d={ant} className="prev" /><path d={act} className="act" />
        </g>
        {d && at !== null && <><line x1={x(at)} x2={x(at)} y1={T} y2={y(0)} className="cross" /><circle cx={x(at)} cy={y(d.prev[k])} r="4.500" className="dot p" /><circle cx={x(at)} cy={y(d[k])} r="5.500" className="dot" /></>}
      </svg>
      {d && at !== null && (
        <div className="tip" style={{ left: Math.min(w - 184, Math.max(L, x(at) - 90)) }}>
          <p><i className="l1" />{dayLabel(d.day)}<strong>{fmt(d[k])}</strong></p><p><i className="l2" />{dayLabel(d.prev.day)}<strong>{fmt(d.prev[k])}</strong></p>
        </div>
      )}
    </div>
  );
}

export function Bars({ rows, fmt }: { rows: { id: string; name: string; v: number; note?: string }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.v)), [ref, v] = useVisto<HTMLUListElement>('0px 0px -5% 0px');
  return <ul className={'bars' + (v ? ' vio' : '')} ref={ref}>{rows.map((r) => <li key={r.id}><span>{r.name}</span><b>{fmt(r.v)}{r.note && <small>{r.note}</small>}</b><i style={{ width: (r.v / max) * 100 + '%' }} /></li>)}</ul>;
}

export function Funnel({ steps }: { steps: Metrics['embudo'] }) {
  const max = Math.max(1, steps[0][1]), [ref, v] = useVisto<HTMLOListElement>('0px 0px -5% 0px');
  return (
    <ol className={'funnel' + (v ? ' vio' : '')} ref={ref}>
      {steps.map(([t, v], i) => {
        const prev = i ? steps[i - 1][1] : 0;
        return <li key={t}><span>{t}</span><b>{int(v)}</b><i style={{ width: Math.max(0.6, (v / max) * 100) + '%' }} />{i > 0 && prev > 0 && <small>{Math.round((v / prev) * 100)} % del paso anterior</small>}</li>;
      })}
    </ol>
  );
}

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export function Moments({ m }: { m: number[][] }) {
  const max = Math.max(1, ...m.flat());
  const [d, h] = [m.findIndex((r) => r.includes(max)), m.find((r) => r.includes(max))?.indexOf(max) ?? 0];
  const hay = m.flat().some(Boolean);
  return (
    <>
      <p className="finding">{hay ? `Los ${DIAS[d].toLowerCase().replace(/(sábado|domingo)$/, '$1s')} de ${h * 3} a ${h * 3 + 3} h es cuando más pedidos entran.` : 'Todavía no entraron pedidos en este período.'}</p>
      <div className="heat" role="table" aria-label="Pedidos por día y hora">
        <div role="row" className="heat-h"><span role="columnheader" />{m[0].map((_, i) => <span role="columnheader" key={i}>{i * 3}</span>)}</div>
        {m.map((r, i) => <div role="row" key={i}><span role="rowheader">{DIAS[i].slice(0, 3)}</span>{r.map((v, j) => <i role="cell" key={j} title={`${DIAS[i]}, ${j * 3} a ${j * 3 + 3} h: ${v} ${v === 1 ? 'pedido' : 'pedidos'}`} style={{ background: v ? `color-mix(in oklab, var(--h1) ${Math.round((v / max) * 100)}%, var(--h0))` : 'var(--a-fill)', color: v / max > 0.42 ? 'var(--ht1)' : 'var(--ht0)' }}>{v || ''}</i>)}</div>)}
      </div>
    </>
  );
}
