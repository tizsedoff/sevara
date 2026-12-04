import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Logo from '../components/Logo';
import { api } from '../api';
import { money, waLink, type Product } from '../types';

export default function ProductPage() {
  const { id } = useParams();
  const [p, setP] = useState<Product | null | undefined>(undefined);

  useEffect(() => {
    api.products().then((all) => setP(all.find((x) => x.id === id) || null)).catch(() => setP(null));
  }, [id]);

  if (p === undefined) return <section className="page"><div className="wrap"><p className="msg">Cargando…</p></div></section>;
  if (p === null)
    return (
      <section className="page">
        <div className="wrap">
          <p className="msg">Este producto no está disponible.</p>
          <Link className="btn" to="/catalogo">Volver al catálogo</Link>
        </div>
      </section>
    );

  return (
    <section className="page">
      <div className="wrap pdetail">
        <div className="pshow">{p.image ? <img src={p.image} alt={p.name} /> : <Logo size={120} />}</div>
        <div>
          <Link to={`/catalogo?cat=${encodeURIComponent(p.category)}`} className="crumb">{p.category}</Link>
          <h2>{p.name}</h2>
          <div className="price big gold">{money(p)}</div>
          <p className="intro">{p.description}</p>
          <div className="acts">
            <a className="btn solid" href={waLink(`Hola SEVARA, quiero consultar por: ${p.name}`)} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>
            <Link className="btn" to="/catalogo">Volver al catálogo</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
