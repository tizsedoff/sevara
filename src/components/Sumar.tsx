import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { volar } from '../lib/volar';
import { add } from '../store/shop';
import type { Product } from '../types';
import { line } from './Line';

/** El botón de compra: suma, confirma ahí mismo y manda la foto (o hace saltar el 3D) hasta el pedido. */
export default function Sumar({ p, qty = 1, color, className = 'act', children = 'Sumar al pedido', label, luego }: { p: Product; qty?: number; color?: string; className?: string; children?: string; label?: string; luego?: () => void }) {
  const [ok, setOk] = useState(false), t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    if (!add(p, qty, color, false)) return;
    line.salta(p.id); volar(e.currentTarget.closest('.stand, .ficha')?.querySelector<HTMLElement>('.photo') || null);
    setOk(true); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 1500); luego?.();
  };
  return <><button type="button" className={`${className} sum${ok ? ' ok' : ''}`} onClick={click} aria-label={label}><span>{children}</span><span aria-hidden="true">Sumado</span></button><span className="vh" role="status">{ok ? `${p.name}, sumado a tu pedido` : ''}</span></>;
}
