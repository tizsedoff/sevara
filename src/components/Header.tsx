import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Logo from './Logo';

export default function Header() {
  const [solid, setSolid] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      setSolid(scrollY > 40);
      setProgress(h > 0 ? scrollY / h : 0);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      <div className="bar" style={{ width: progress * 100 + '%' }} />
      <header className={'hd' + (solid ? ' solid' : '')}>
        <div className="wrap hd-in">
          <Link to="/" className="brand" aria-label="SEVARA Global Group">
            <Logo />
            <span className="gold">SEVARA</span>
          </Link>
          <nav className="nav">
            <NavLink to="/" end>Inicio</NavLink>
            <NavLink to="/catalogo">Catálogo</NavLink>
            <Link to="/#proceso">Proceso</Link>
            <Link to="/#contacto">Contacto</Link>
          </nav>
        </div>
      </header>
    </>
  );
}
