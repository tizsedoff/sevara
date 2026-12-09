import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useSite } from '../site';
import { contactLink, money, type Product } from '../types';
import { useTilt } from './useTilt';

export default function ProductCard({ p, category }: { p: Product; category?: string }) {
  const { settings } = useSite();
  const tilt = useTilt<HTMLElement>(7);
  const link = contactLink(settings, `Hola, quiero consultar por: ${p.name}`);
  const to = `/producto/${p.id}`;

  return (
    <article className="pcard" ref={tilt.ref} onMouseMove={tilt.onMouseMove} onMouseLeave={tilt.onMouseLeave}>
      <Link to={to} className="pimg" aria-label={p.name}>
        {p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span className="noimg"><Logo size={64} /></span>}
        {!p.available && <span className="badge">Agotado</span>}
      </Link>
      <div className="pbody">
        {category && <small>{category}</small>}
        <h3><Link to={to}>{p.name}</Link></h3>
        <div className="price">{money(p)}</div>
        {link && p.available ? (
          <a className="btn sm full shine" href={link} target="_blank" rel="noreferrer">Consultar</a>
        ) : (
          <Link className="btn sm full ghost" to={to}>Ver detalle</Link>
        )}
      </div>
    </article>
  );
}
