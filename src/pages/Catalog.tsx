import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { api } from '../api';
import { useSite } from '../site';
import { norm, type Product } from '../types';

const SORTS: Record<string, string> = {
  nuevos: 'Más nuevos',
  menor: 'Precio: menor a mayor',
  mayor: 'Precio: mayor a menor',
  az: 'Nombre A-Z',
};

export default function Catalog() {
  const { categories, settings } = useSite();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[] | null>(null);
  const [error, setError] = useState('');

  const cat = params.get('cat') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') && SORTS[params.get('sort')!] ? params.get('sort')! : 'nuevos';

  useEffect(() => {
    api.products().then(setItems).catch((e: Error) => setError(e.message));
  }, []);

  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    (items || []).forEach((p) => (m[p.category] = (m[p.category] || 0) + 1));
    return m;
  }, [items]);

  const list = useMemo(() => {
    const s = norm(q.trim());
    const out = (items || []).filter(
      (p) => (!cat || p.category === cat) && (!s || norm(p.name + ' ' + p.description).includes(s))
    );
    const price = (p: Product) => (p.price > 0 ? p.price : Number.POSITIVE_INFINITY);
    if (sort === 'menor') out.sort((a, b) => price(a) - price(b));
    else if (sort === 'mayor') out.sort((a, b) => (b.price || -1) - (a.price || -1));
    else if (sort === 'az') out.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    else out.sort((a, b) => b.createdAt - a.createdAt);
    return out;
  }, [items, cat, q, sort]);

  const catName = (id: string) => categories.find((c) => c.id === id)?.name;
  const filtered = !!(cat || q);

  return (
    <section className="catalog">
      <div className="wrap">
        <h1>Catálogo</h1>
        <p className="how">
          Elegí un producto y consultá por WhatsApp el precio final y el envío.
        </p>

        <div className="tools">
          <input
            className="search"
            type="search"
            placeholder="Buscar producto"
            value={q}
            onChange={(e) => update({ q: e.target.value })}
            aria-label="Buscar producto"
          />
          <select className="sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'nuevos' ? '' : e.target.value })} aria-label="Ordenar">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="chips" role="tablist" aria-label="Categorías">
          <button className={'chip' + (!cat ? ' on' : '')} onClick={() => update({ cat: '' })}>
            Todos{items ? ` (${items.length})` : ''}
          </button>
          {categories.filter((c) => counts[c.id]).map((c) => (
            <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => update({ cat: c.id })}>
              {c.name} ({counts[c.id]})
            </button>
          ))}
        </div>

        {error && <p className="msg err">{error}</p>}

        {items && !error && (
          <div className="count">
            {list.length} {list.length === 1 ? 'producto' : 'productos'}
            {filtered && (
              <button className="link" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>
            )}
          </div>
        )}

        {!items && !error && (
          <div className="pgrid" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skel" />)}
          </div>
        )}

        {items && list.length === 0 && (
          <div className="empty-state">
            <p>{items.length === 0 ? `Pronto vamos a cargar productos en ${settings.storeName}.` : 'No encontramos productos con esa búsqueda.'}</p>
            {filtered && <button className="btn sm" onClick={() => setParams({}, { replace: true })}>Ver todos los productos</button>}
          </div>
        )}

        <div className="pgrid">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} category={catName(p.category)} />
          ))}
        </div>
      </div>
    </section>
  );
}
