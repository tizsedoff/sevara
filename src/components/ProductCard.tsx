import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { money, type Product } from '../types';
import Logo from './Logo';

export default function ProductCard({ p }: { p: Product }) {
  const ref = useRef<HTMLAnchorElement>(null);

  const move = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 14}deg) translateZ(8px)`;
    el.style.setProperty('--mx', x * 100 + '%');
    el.style.setProperty('--my', y * 100 + '%');
  };

  return (
    <Link
      ref={ref}
      to={`/producto/${p.id}`}
      className="pcard"
      onMouseMove={move}
      onMouseLeave={() => ref.current && (ref.current.style.transform = '')}
    >
      <div className="pimg">
        {p.image ? <img src={p.image} alt={p.name} loading="lazy" /> : <Logo size={64} />}
      </div>
      <div className="pbody">
        <small>{p.category}</small>
        <h3>{p.name}</h3>
        <span className="price gold">{money(p)}</span>
      </div>
    </Link>
  );
}
