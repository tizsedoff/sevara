import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useSite } from '../site';
import { contactLink } from '../types';

export default function Header() {
  const { settings } = useSite();
  const [solid, setSolid] = useState(false);
  const [progress, setProgress] = useState(0);
  const link = contactLink(settings, 'Hola, quiero hacer una consulta.');

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      setSolid(scrollY > 30);
      setProgress(h > 0 ? scrollY / h : 0);
    };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    return () => removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={'hd' + (solid ? ' solid' : '')}>
      {settings.notice && <div className="notice"><span>{settings.notice}</span></div>}
      <header>
        <div className="wrap hd-in">
          <Link to="/" className="brand" aria-label={settings.storeName + ' - inicio'}>
            <Logo />
            <span className="brand-t">
              <b>{settings.storeName}</b>
              <small>GLOBAL GROUP</small>
            </span>
          </Link>
          {link && (
            <a className="btn sm ghost" href={link} target="_blank" rel="noreferrer">Escribinos</a>
          )}
        </div>
      </header>
      <div className="bar" style={{ width: progress * 100 + '%' }} />
    </div>
  );
}
