import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useSite } from '../site';
import { contactLink, money, type Product } from '../types';

export default function ProductPage() {
  const { id = '' } = useParams();
  const { categories, settings } = useSite();
  const [p, setP] = useState<Product | null | undefined>(undefined);
  const [img, setImg] = useState(0);

  useEffect(() => {
    setP(undefined);
    setImg(0);
    api.product(id).then(setP).catch(() => setP(null));
  }, [id]);

  if (p === undefined)
    return <section className="page"><div className="wrap"><p className="msg">Cargando…</p></div></section>;

  if (p === null)
    return (
      <section className="page">
        <div className="wrap">
          <p className="msg">Este producto ya no está disponible.</p>
          <Link className="btn sm" to="/">Volver al catálogo</Link>
        </div>
      </section>
    );

  const cat = categories.find((c) => c.id === p.category);
  const link = contactLink(settings, `Hola, quiero consultar por: ${p.name}`);

  return (
    <section className="page">
      <div className="wrap">
        <Link to={cat ? `/?cat=${cat.id}` : '/'} className="back">← {cat ? cat.name : 'Catálogo'}</Link>
        <div className="pdetail">
          <div>
            <div className="pshow">
              {p.images[img] ? <img src={p.images[img]} alt={p.name} /> : <span className="noimg">Sin foto</span>}
              {!p.available && <span className="badge">Agotado</span>}
            </div>
            {p.images.length > 1 && (
              <div className="thumbs">
                {p.images.map((u, i) => (
                  <button key={u} className={i === img ? 'on' : ''} onClick={() => setImg(i)} aria-label={`Foto ${i + 1}`}>
                    <img src={u} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="pinfo">
            <h1>{p.name}</h1>
            <div className="price big">{money(p)}</div>
            <p className="avail">{p.available ? 'Disponible' : 'Agotado por el momento'}</p>
            {p.description && <p className="desc">{p.description}</p>}
            {link && (
              <a className="btn full" href={link} target="_blank" rel="noreferrer">
                {p.available ? 'Consultar por WhatsApp' : 'Avisarme cuando haya stock'}
              </a>
            )}
            <p className="note">El precio final y el envío se confirman por mensaje.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
