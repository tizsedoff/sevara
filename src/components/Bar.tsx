import { money } from '../lib/format';
import { count, show, useShop } from '../store/shop';

/** Con algo en el pedido, el paso siguiente queda siempre a mano. */
export default function Bar({ si = true }: { si?: boolean }) {
  const { site, cart, panel } = useShop(), n = count(cart);
  const total = cart.reduce((a, l) => a + l.qty * (site!.products.find((p) => p.id === l.id)?.price || 0), 0), on = si && n > 0 && !panel;
  return (
    <aside className={'fija' + (on ? ' on' : '')} inert={!on} aria-label="Tu pedido">
      <p><b className="fija-n" key={n}>{n}</b> {n === 1 ? 'producto' : 'productos'}<strong>{money(total)}</strong></p>
      <button className="act oro" onClick={() => show('cart')}>Terminar pedido</button>
    </aside>
  );
}
