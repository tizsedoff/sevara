import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Reveal from '../components/Reveal';
import ProductCard from '../components/ProductCard';
import { api } from '../api';
import { CATEGORIES, type Product } from '../types';

export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const cat = params.get('cat') || '';

  useEffect(() => {
    api.products().then(setItems).catch((e: Error) => setError(e.message));
  }, []);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || []).filter(
      (p) => (!cat || p.category === cat) && (!s || (p.name + ' ' + p.description).toLowerCase().includes(s))
    );
  }, [items, cat, q]);

  const pick = (c: string) => (c ? setParams({ cat: c }) : setParams({}));

  return (
    <section className="page">
      <div className="wrap">
        <Reveal as="h2">Catálogo</Reveal>
        <Reveal className="filters">
          <button className={'chip' + (!cat ? ' on' : '')} onClick={() => pick('')}>Todos</button>
          {CATEGORIES.map((c) => (
            <button key={c} className={'chip' + (cat === c ? ' on' : '')} onClick={() => pick(c)}>{c}</button>
          ))}
          <input className="search" placeholder="Buscar producto" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar producto" />
        </Reveal>
        {error && <p className="msg">{error}</p>}
        {!items && !error && <p className="msg">Cargando productos…</p>}
        {items && list.length === 0 && <p className="msg">No encontramos productos con ese filtro. Probá con otra categoría.</p>}
        <div className="pgrid">
          {list.map((p, i) => (
            <Reveal key={p.id} delay={(i % 3) * 80}><ProductCard p={p} /></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
