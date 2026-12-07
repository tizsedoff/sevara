import { useRef, type MouseEvent } from 'react';

/** Inclinación 3D con el mouse y luz que sigue al cursor (variables --mx / --my). */
export function useTilt<T extends HTMLElement>(max = 8) {
  const ref = useRef<T>(null);
  const onMouseMove = (e: MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateY(${(x - 0.5) * max * 2}deg) rotateX(${(0.5 - y) * max * 2}deg)`;
    el.style.setProperty('--mx', x * 100 + '%');
    el.style.setProperty('--my', y * 100 + '%');
  };
  const onMouseLeave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return { ref, onMouseMove, onMouseLeave };
}
