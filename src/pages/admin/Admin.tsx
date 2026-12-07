import { useState, type FormEvent } from 'react';
import { api, getToken, setToken } from '../../api';
import ProductsTab from './ProductsTab';
import CategoriesTab from './CategoriesTab';
import SettingsTab from './SettingsTab';

type Tab = 'productos' | 'categorias' | 'ajustes';
const TABS: [Tab, string][] = [
  ['productos', 'Productos'],
  ['categorias', 'Categorías'],
  ['ajustes', 'Ajustes'],
];

function Login({ onOk }: { onOk: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { token } = await api.login(pw);
      setToken(token);
      onOk();
    } catch (x) {
      setErr((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="wrap login">
      <h1>Administración</h1>
      <form onSubmit={go} className="aform">
        <label>
          Contraseña
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
        </label>
        {err && <p className="msg err">{err}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!getToken());
  const [tab, setTab] = useState<Tab>('productos');

  const logout = () => {
    setToken('');
    setAuthed(false);
  };

  if (!authed) return <Login onOk={() => setAuthed(true)} />;

  return (
    <div className="wrap admin">
      <div className="admin-top">
        <h1>Administración</h1>
        <button className="btn sm ghost" onClick={logout}>Salir</button>
      </div>
      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'productos' && <ProductsTab onLogout={logout} />}
      {tab === 'categorias' && <CategoriesTab onLogout={logout} />}
      {tab === 'ajustes' && <SettingsTab onLogout={logout} />}
    </div>
  );
}
