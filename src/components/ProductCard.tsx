import { Link } from 'react-router-dom';
import { useSite } from '../site';
import { contactLink, money, type Product } from '../types';

export default function ProductCard({ p, category }: { p: Product; category?: string }) {
  const { settings } = useSite();
  const link = contactLink(settings, `Hola, quiero consultar por: ${p.name}`);
  const to = `/producto/${p.id}`;

  return (
    <article className="pcard">
      <Link to={to} className="pimg" aria-label={p.name}>
        {p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" /> : <span className="noimg">Sin foto</span>}
        {!p.available && <span className="badge">Agotado</span>}
      </Link>
      <div className="pbody">
        {category && <small>{category}</small>}
        <h3><Link to={to}>{p.name}</Link></h3>
        <div className="price">{money(p)}</div>
        {link && p.available && (
          <a className="btn sm full" href={link} target="_blank" rel="noreferrer">Consultar</a>
        )}
      </div>
    </article>
  );
}
