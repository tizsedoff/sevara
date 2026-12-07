import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import Reveal from '../components/Reveal';
import { api } from '../api';
import { useSite } from '../site';
import { norm, type Product } from '../types';

const SORTS: Record<string, string> = {
  nuevos: 'Más nuevos',
  menor: 'Precio: menor a mayor',
  mayor: 'Precio: mayor a menor',
  az: 'Nombre A-Z',
};

const STEPS: [string, string][] = [
  ['Elegí', 'Mirá el catálogo y encontrá lo que buscás.'],
  ['Consultá', 'Escribinos por WhatsApp con un toque.'],
  ['Recibilo', 'Coordinamos el pago y el envío a tu puerta.'],
];

const goCatalog = () => document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });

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
  const pickCat = (id: string, scroll = false) => {
    update({ cat: id });
    if (scroll) setTimeout(goCatalog, 60);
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

  const visibleCats = categories.filter((c) => counts[c.id]);
  const catName = (id: string) => categories.find((c) => c.id === id)?.name;
  const filtered = !!(cat || q);
  const marquee = categories.length ? [...categories, ...categories, ...categories, ...categories] : [];

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-txt">
            <p className="tag in" style={{ animationDelay: '.05s' }}>Importación directa desde China</p>
            <h1 className="in" style={{ animationDelay: '.15s' }}>
              Lo mejor de China,<br /><span className="shimmer">directo a tu puerta.</span>
            </h1>
            <p className="lead in" style={{ animationDelay: '.3s' }}>
              Productos seleccionados en origen. Elegí lo que te guste y consultanos por WhatsApp.
            </p>
            <div className="acts in" style={{ animationDelay: '.45s' }}>
              <button className="btn shine" onClick={goCatalog}>Ver catálogo</button>
            </div>
            {visibleCats.length > 0 && (
              <div className="pills in" style={{ animationDelay: '.6s' }}>
                {visibleCats.map((c) => (
                  <button key={c.id} className="pill-l" onClick={() => pickCat(c.id, true)}>{c.name}</button>
                ))}
              </div>
            )}
          </div>
        </div>
        <button className="cue" onClick={goCatalog} aria-label="Bajar al catálogo"><span /></button>
      </section>

      <section className="steps-s">
        <div className="wrap steps">
          {STEPS.map(([t, d], i) => (
            <Reveal key={t} delay={i * 110} className="step">
              <i>{i + 1}</i>
              <div><h3>{t}</h3><p>{d}</p></div>
            </Reveal>
          ))}
        </div>
      </section>

      {marquee.length > 0 && (
        <div className="marquee" aria-hidden="true">
          <div className="track">
            {marquee.map((c, i) => (
              <span key={i}>{c.name}<em>✦</em></span>
            ))}
          </div>
        </div>
      )}

      <section className="catalog" id="catalogo">
        <div className="toolbar">
          <div className="wrap">
            <div className="tools">
              <input className="search" type="search" placeholder="Buscar producto" value={q} onChange={(e) => update({ q: e.target.value })} aria-label="Buscar producto" />
              <select className="sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'nuevos' ? '' : e.target.value })} aria-label="Ordenar">
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="chips" role="tablist" aria-label="Categorías">
              <button className={'chip' + (!cat ? ' on' : '')} onClick={() => pickCat('')}>Todos{items ? ` (${items.length})` : ''}</button>
              {visibleCats.map((c) => (
                <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => pickCat(c.id)}>{c.name} ({counts[c.id]})</button>
              ))}
            </div>
          </div>
        </div>

        <div className="wrap">
          {error && <p className="msg err">{error}</p>}
          {items && !error && (
            <div className="count">
              {list.length} {list.length === 1 ? 'producto' : 'productos'}
              {filtered && <button className="link" onClick={() => setParams({}, { replace: true })}>Quitar filtros</button>}
            </div>
          )}
          {!items && !error && (
            <div className="pgrid" aria-busy="true">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skel" />)}</div>
          )}
          {items && list.length === 0 && (
            <div className="empty-state">
              <p>{items.length === 0 ? `Pronto vamos a cargar productos en ${settings.storeName}.` : 'No encontramos productos con esa búsqueda.'}</p>
              {filtered && <button className="btn sm" onClick={() => setParams({}, { replace: true })}>Ver todos los productos</button>}
            </div>
          )}
          <div className="pgrid">
            {list.map((p, i) => (
              <Reveal key={p.id} delay={(i % 4) * 70}><ProductCard p={p} category={catName(p.category)} /></Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
