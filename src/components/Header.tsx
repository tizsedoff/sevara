import { useEffect, useState } from 'react';
import { href, useRoute } from '../store/router';
import { count, show, useShop } from '../store/shop';
import Logo from './Logo';

export default function Header() {
  const { site, cart } = useShop(), { page } = useRoute(), n = count(cart), s = site!.settings;
  const [modo, setModo] = useState('');
  useEffect(() => {
    if (page) return setModo('');
    let y = scrollY;
    const f = () => {
      const fin = (document.querySelector<HTMLElement>('.home')?.offsetHeight || 0) - 70, d = scrollY - y;
      if (scrollY < fin) setModo(''); else if (Math.abs(d) > 4) setModo(d > 0 ? ' fuera' : ' fondo');
      y = scrollY;
    };
    addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f);
  }, [page]);
  const buscar = () => setTimeout(() => document.getElementById('q')?.focus(), 80);
  return (
    <header className={'top' + (page ? '' : ' fix') + modo}>
      <a href={href()} aria-label={s.storeName + ', inicio'}><Logo s={s} /></a>
      <nav aria-label="Principal">
        <a href={href('catalogo')} aria-current={page === 'catalogo' ? 'page' : undefined}>Catálogo</a>
        <a href={href('catalogo')} onClick={buscar} className="no-s">Buscar</a>
        <button className="pedido" onClick={() => show('cart')}>Pedido{n > 0 && <b key={n}>{n}</b>}</button>
      </nav>
    </header>
  );
}
