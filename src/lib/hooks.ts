import { useEffect, useRef, useState } from 'react';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useMedia(q: string) {
  const [m, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const l = matchMedia(q), f = () => set(l.matches); f(); l.addEventListener('change', f); return () => l.removeEventListener('change', f); }, [q]);
  return m;
}
/** Cierra con Escape, bloquea el scroll de atrás y devuelve el foco al salir. */
export function useDialog(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(close); cb.current = close;
  useEffect(() => {
    if (!open) return;
    const antes = document.activeElement as HTMLElement | null;
    const box = ref.current;
    document.documentElement.classList.add('locked');
    (box?.querySelector<HTMLElement>('[data-autofocus]') || box)?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); cb.current(); }
      if (e.key !== 'Tab' || !box) return;
      const f = [...box.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input,select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent);
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z?.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    addEventListener('keydown', key);
    return () => { removeEventListener('keydown', key); document.documentElement.classList.remove('locked'); antes?.focus?.({ preventScroll: true }); };
  }, [open]);
  return ref;
}
/** Pasa a verdadero la primera vez que el elemento entra en pantalla, y queda así. */
export function useVisto<T extends Element>(margin = '0px 0px -14% 0px') {
  const ref = useRef<T>(null), [v, set] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { set(true); io.disconnect(); } }, { rootMargin: margin });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, [margin]);
  return [ref, v] as const;
}
export function useInView<T extends Element>(margin = '0px') {
  const ref = useRef<T>(null);
  const [inView, set] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin: margin }); if (ref.current) io.observe(ref.current); return () => io.disconnect(); }, [margin]);
  return [ref, inView] as const;
}
