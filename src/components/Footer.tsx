import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="ft">
      <div className="wrap ft-in">
        <span className="brand"><span className="gold">SEVARA</span></span>
        <span>© {new Date().getFullYear()} SEVARA Global Group. Todos los derechos reservados.</span>
        <Link to="/admin" className="ft-admin">Administración</Link>
      </div>
    </footer>
  );
}
