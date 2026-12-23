import { href, useRoute } from '../store/router';
import { count, show, useShop } from '../store/shop';
import Logo from './Logo';

export default function Header() {
  const { site, cart } = useShop(), { page } = useRoute(), n = count(cart), s = site!.settings;
  const buscar = () => setTimeout(() => document.getElementById('q')?.focus(), 80);
  return (
    <header className={'top' + (page ? '' : ' fix')}>
      <a href={href()} aria-label={s.storeName + ', inicio'}><Logo s={s} /></a>
      <nav aria-label="Principal">
        <a href={href('catalogo')} aria-current={page === 'catalogo' ? 'page' : undefined}>Catálogo</a>
        <a href={href('catalogo')} onClick={buscar} className="no-s">Buscar</a>
        <button onClick={() => show('cart')}>Pedido{n > 0 && <b key={n}>{n}</b>}</button>
      </nav>
    </header>
  );
}
