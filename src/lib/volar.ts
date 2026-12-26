import { reduced } from './hooks';

/** La foto del producto viaja desde el estante hasta el pedido. */
export function volar(foto: HTMLElement | null) {
  if (!foto || reduced() || !foto.animate) return;
  requestAnimationFrame(() => {
    const barra = document.querySelector<HTMLElement>('.fija.on .fija-n'), top = document.querySelector<HTMLElement>('.top .pedido');
    const a = foto.getBoundingClientRect(), b = (barra || top)?.getBoundingClientRect(); if (!b || !a.width) return;
    // la barra todavía está subiendo: se apunta a donde va a quedar
    const y = barra ? innerHeight - 40 : b.top + b.height / 2;
    const c = foto.cloneNode(true) as HTMLElement;
    c.classList.add('vuela'); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('loading');
    Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', bottom: 'auto', width: a.width + 'px', height: a.height + 'px', maxWidth: 'none', maxHeight: 'none', margin: '0', zIndex: '70', pointerEvents: 'none', viewTransitionName: 'none' });
    document.body.append(c);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = y - a.top - a.height / 2;
    c.animate([
      { transform: 'none', opacity: 1, easing: 'cubic-bezier(.3,0,.6,1)' },
      { transform: `translate(${dx * 0.3}px, ${Math.min(-50, dy * 0.2)}px) scale(.8)`, opacity: 1, offset: 0.38, easing: 'cubic-bezier(.5,0,.8,.6)' },
      { transform: `translate(${dx}px, ${dy}px) scale(.1)`, opacity: 0.5 },
    ], { duration: 720 }).finished.finally(() => c.remove());
  });
}
