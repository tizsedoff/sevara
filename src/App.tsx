import { Component, lazy, Suspense, useEffect, useMemo, type ReactNode } from 'react';
import Cart from './components/Cart';
import Header from './components/Header';
import Line from './components/Line';
import { Mark } from './components/Logo';
import Catalog from './pages/Catalog';
import Home from './pages/Home';
import ProductPage from './pages/ProductPage';
import { terminar } from './lib/intro';
import { onLine } from './lib/order';
import { useRoute } from './store/router';
import { loadSite, track, useShop } from './store/shop';

const Admin = lazy(() => import('./admin/Admin'));

class Guard extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return <main className="fallo"><h1>Algo se rompió en esta pantalla</h1><p>{this.state.err.message}</p><button className="btn gold" onClick={() => location.reload()}>Volver a cargar</button></main>;
  }
}
const Espera = () => <div className="wait" role="status" aria-label="Cargando"><Mark size={64} /></div>;

export default function App() {
  const { site, error, toast } = useShop();
  const { page } = useRoute();
  useEffect(() => { loadSite(); }, []);
  useEffect(() => { if (error) terminar(); }, [error]);
  useEffect(() => { if (page !== 'admin') track('visita'); }, [page]);
  // la vista general va sobre negro; todo lo demás, sobre dorado
  useEffect(() => { if (page) document.documentElement.dataset.ground = page === 'admin' ? '' : 'gold'; }, [page]);
  const items = useMemo(() => (site ? onLine(site) : []), [site]);
  if (error && !site) return <main className="fallo"><h1>No pudimos cargar el catálogo</h1><p>{error}</p><button className="btn gold" onClick={loadSite}>Probar de nuevo</button></main>;
  if (!site) return <Espera />;
  return (
    <Guard key={page === 'admin' ? 'admin' : 'tienda'}>
      {page === 'admin' ? <Suspense fallback={<Espera />}><Admin /></Suspense> : (
        <>
          <Line items={items} cats={site.categories} shown={page !== 'catalogo'} />
          <Header />
          {page === 'catalogo' ? <Catalog /> : page === 'producto' ? <ProductPage /> : <Home />}
          <Cart />
        </>
      )}
      <p className={'toast' + (toast ? ' on' : '')} role="status">{toast}</p>
    </Guard>
  );
}
