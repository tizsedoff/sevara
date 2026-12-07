import { Link } from 'react-router-dom';
import { useSite } from '../site';

export default function Footer() {
  const { settings } = useSite();
  const wa = settings.whatsapp.replace(/\D/g, '');
  return (
    <footer className="ft">
      <div className="wrap ft-in">
        <span>© {new Date().getFullYear()} {settings.storeName} Global Group</span>
        <span className="ft-links">
          {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
          {settings.instagram && (
            <a href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer">Instagram</a>
          )}
          <Link to="/admin" className="ft-admin">Admin</Link>
        </span>
      </div>
    </footer>
  );
}
