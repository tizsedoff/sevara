import { Link } from 'react-router-dom';
import Logo from './Logo';
import { useSite } from '../site';
import { contactLink } from '../types';

export default function Header() {
  const { settings } = useSite();
  const link = contactLink(settings, 'Hola, quiero hacer una consulta.');

  return (
    <>
      {settings.notice && <div className="notice">{settings.notice}</div>}
      <header className="hd">
        <div className="wrap hd-in">
          <Link to="/" className="brand" aria-label={settings.storeName + ' - inicio'}>
            <Logo />
            <span className="brand-t">
              <b>{settings.storeName}</b>
              <small>GLOBAL GROUP</small>
            </span>
          </Link>
          {link && (
            <a className="btn sm" href={link} target="_blank" rel="noreferrer">
              Escribinos
            </a>
          )}
        </div>
      </header>
    </>
  );
}
