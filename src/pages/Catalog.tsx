import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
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

const ICONS = {
  alert: <><circle cx="24" cy="24" r="20" /><path d="M24 14v13M24 33v1" /></>,
  box: <><path d="M6 15 24 6l18 9v18L24 42 6 33V15Z" /><path d="M6 15l18 9 18-9M24 24v18" /></>,
  search: <><circle cx="21" cy="21" r="13" /><path d="m31 31 11 11" /></>,
};

function State({ icon, title, text, children }: { icon: keyof typeof ICONS; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="state" role="status">
      <svg viewBox="0 0 48 48" aria-hidden="true">{ICONS[icon]}</svg>
      <h3>{title}</h3>
      <p>{text}</p>
      {children && <div className="acts">{children}</div>}
    </div>
  );
}

export default function Catalog() {
  const { categories, settings, ready } = useSite();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);

  const cat = params.get('cat') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') && SORTS[params.get('sort')!] ? params.get('sort')! : 'nuevos';

  const load = useCallback(() => {
    setFailed(false);
    setItems(null);
    api.products().then(setItems).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const update = (next: Record<string, string>) => {
    const p = new URLSearchParams(params);
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p, { replace: true });
  };
  const clear = () => setParams({}, { replace: true });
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
  const hasProducts = !!items && items.length > 0;
  const marquee = categories.length ? [...categories, ...categories, ...categories, ...categories] : [];

  return (
    <>
      <section className="hero">
        <div className="wrap hero-in">
          <div className="hero-txt">
            {ready && (
              <>
                <h1 className="in" style={{ animationDelay: '.1s' }}>
                  {settings.heroTitle}<br /><span className="shimmer">{settings.heroAccent}</span>
                </h1>
                <p className="lead in" style={{ animationDelay: '.25s' }}>{settings.heroText}</p>
                <div className="acts in" style={{ animationDelay: '.4s' }}>
                  <button className="btn shine" onClick={goCatalog}>Ver catálogo</button>
                </div>
                {visibleCats.length > 0 && (
                  <div className="pills in" style={{ animationDelay: '.55s' }}>
                    {visibleCats.map((c) => (
                      <button key={c.id} className="pill-l" onClick={() => pickCat(c.id, true)}>{c.name}</button>
                    ))}
                  </div>
                )}
              </>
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
            {marquee.map((c, i) => <span key={i}>{c.name}<em>✦</em></span>)}
          </div>
        </div>
      )}

      <section className="catalog" id="catalogo">
        <div className="wrap sec-head">
          <h2>Catálogo</h2>
          {hasProducts && (
            <div className="count">
              {list.length} {list.length === 1 ? 'producto' : 'productos'}
              {filtered && <button className="link" onClick={clear}>Quitar filtros</button>}
            </div>
          )}
        </div>

        {hasProducts && (
          <div className="toolbar">
            <div className="wrap">
              <div className="tools">
                <label className="sbox">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
                  <input className="search" type="text" placeholder="Buscar producto" value={q} onChange={(e) => update({ q: e.target.value })} aria-label="Buscar producto" />
                  {q && <button type="button" className="clear" onClick={() => update({ q: '' })} aria-label="Borrar búsqueda">✕</button>}
                </label>
                <select className="sort" value={sort} onChange={(e) => update({ sort: e.target.value === 'nuevos' ? '' : e.target.value })} aria-label="Ordenar">
                  {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="chips" role="tablist" aria-label="Categorías">
                <button className={'chip' + (!cat ? ' on' : '')} onClick={() => pickCat('')}>Todos <b>{items!.length}</b></button>
                {visibleCats.map((c) => (
                  <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => pickCat(c.id)}>{c.name} <b>{counts[c.id]}</b></button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="wrap">
          {failed && (
            <State icon="alert" title="No pudimos cargar el catálogo" text="Puede ser un problema de conexión. Probá de nuevo en unos segundos.">
              <button className="btn sm" onClick={load}>Reintentar</button>
            </State>
          )}

          {!items && !failed && (
            <div className="pgrid" aria-busy="true">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skel" />)}</div>
          )}

          {items && items.length === 0 && (
            <State icon="box" title="Estamos preparando el catálogo" text={`Muy pronto vas a ver acá los primeros productos de ${settings.storeName}.`} />
          )}

          {hasProducts && list.length === 0 && (
            <State icon="search" title="Sin resultados" text="No encontramos productos con esa búsqueda. Probá con otras palabras o mirá todo el catálogo.">
              <button className="btn sm" onClick={clear}>Ver todos los productos</button>
            </State>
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
