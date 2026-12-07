import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Globe from './components/Globe';
import Catalog from './pages/Catalog';
import ProductPage from './pages/ProductPage';
import Admin from './pages/admin/Admin';

export default function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <>
      <div className="bg" aria-hidden="true"><i /><i /><i /></div>
      {!isAdmin && <Globe />}
      <Header />
      <main key={pathname} className={'route' + (isAdmin ? ' admin-main' : '')}>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/producto/:id" element={<ProductPage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
