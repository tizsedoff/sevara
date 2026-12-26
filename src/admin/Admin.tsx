import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { DEMO } from '../data';
import Icon, { type IconName } from '../components/Icon';
import Logo from '../components/Logo';
import { useDialog } from '../lib/hooks';
import { go, href, useRoute } from '../store/router';
import { useShop } from '../store/shop';
import Categories from './Categories';
import { Esqueleto } from './Esqueleto';
import Finder from './Finder';
import Inquiries from './Inquiries';
import Orders from './Orders';
import Overview from './Overview';
import Products from './Products';
import SettingsView from './SettingsView';
import { enter, leave, refresh, usePanel, useQuestion } from './store';
import '../styles/admin.css';

const SECCIONES: [string, string, IconName][] = [
  ['', 'Resumen', 'chart'], ['pedidos', 'Pedidos', 'bag'], ['productos', 'Productos', 'tag'],
  ['categorias', 'Categorías', 'layers'], ['consultas', 'Consultas', 'chat'], ['ajustes', 'Ajustes', 'gear'],
];

const TEMA = 'sevara_tema';
const leerTema = () => { try { return localStorage.getItem(TEMA) === 'claro' ? 'claro' : 'oscuro'; } catch { return 'oscuro'; } };
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

function Login() {
  const { settings } = useShop().site!;
  const [pw, setPw] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setErr(''); try { await enter(pw); } catch (x) { setErr((x as Error).message); } setBusy(false); };
  return (
    <main className="login">
      <form onSubmit={go}>
        <a href={href()} aria-label="Volver a la tienda"><Logo s={settings} /></a>
        <h1>Administrá tu tienda</h1>
        <label htmlFor="clave">Contraseña<input id="clave" type="password" autoComplete="current-password" required autoFocus value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn gold" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
        {DEMO && <button type="button" className="more" onClick={() => enter('sevara')}>Entrar a la vista previa sin contraseña</button>}
      </form>
    </main>
  );
}

function Confirm() {
  const q = useQuestion();
  const ref = useDialog(!!q, () => q?.done(false));
  if (!q) return null;
  return (
    <div className="modal"><button className="veil" onClick={() => q.done(false)} aria-label="Cancelar" tabIndex={-1} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="q-t" ref={ref} tabIndex={-1}><h2 id="q-t">{q.title}</h2>{q.text && <p>{q.text}</p>}<div><button className="b" onClick={() => q.done(false)} data-autofocus>Cancelar</button><button className="b danger" onClick={() => q.done(true)}>{q.yes}</button></div></div>
    </div>
  );
}

export default function Admin() {
  const { logged, data, error } = usePanel();
  const { site } = useShop();
  const { id } = useRoute();
  const [sec, det = ''] = [id.split('_')[0], id.split('_')[1]];
  const [tema, setTema] = useState(leerTema), [busca, setBusca] = useState(false);
  useEffect(() => { document.documentElement.dataset.tema = tema; try { localStorage.setItem(TEMA, tema); } catch { /* sigue igual */ } return () => { delete document.documentElement.dataset.tema; }; }, [tema]);
  const cambiarTema = () => setTema(tema === 'claro' ? 'oscuro' : 'claro');
  const extra = useMemo(() => [{ k: 't', t: tema === 'claro' ? 'Pasar a oscuro' : 'Pasar a claro', i: 'eye' as IconName, a: cambiarTema }], [tema]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (logged && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBusca((x) => !x); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [logged]);
  useEffect(() => { if (logged && !data) refresh(); }, [logged]);
  useEffect(() => { document.documentElement.classList.toggle('panel', logged); scrollTo(0, 0); return () => document.documentElement.classList.remove('panel'); }, [logged, sec]);
  // al llegar un aviso con el panel abierto, los pedidos se actualizan solos (salvo que se esté editando algo)
  useEffect(() => {
    if (DEMO || !('serviceWorker' in navigator)) return;
    const f = (e: MessageEvent) => { if (e.data?.tipo === 'abrir') go(new URL(e.data.url).pathname); if (e.data?.tipo === 'abrir' || !sec || sec === 'pedidos') refresh(); };
    navigator.serviceWorker.addEventListener('message', f); return () => navigator.serviceWorker.removeEventListener('message', f);
  }, [sec]);
  // agregado a la pantalla de inicio desde acá, abre el panel y no la tienda
  useEffect(() => {
    const m = document.querySelector('link[rel="manifest"]'); if (!m) return;
    const antes = m.getAttribute('href')!; m.setAttribute('href', '/panel.webmanifest'); return () => m.setAttribute('href', antes);
  }, []);
  if (!logged) return <Login />;
  const nuevos = data?.orders.filter((o) => o.status === 'nuevo').length || 0, sinLeer = data?.inquiries.filter((c) => !c.read).length || 0;
  const badge: Record<string, number> = { pedidos: nuevos, consultas: sinLeer };
  return (
    <div className="adm">
      <aside>
        <a className="adm-logo" href={href()} title="Ver la tienda"><Logo s={site!.settings} /></a>
        <button className="adm-b" onClick={() => setBusca(true)} aria-label="Buscar en el panel"><Icon name="search" size={20} /><span>Buscar</span><kbd>{MAC ? '⌘' : 'Ctrl'} K</kbd></button>
        <nav aria-label="Panel">
          {SECCIONES.map(([k, t, i]) => <a key={k} href={href('admin', k)} aria-current={sec === k ? 'page' : undefined} className={'n-' + (k || 'resumen')}><Icon name={i} /><span>{t}</span>{badge[k] > 0 && <b>{badge[k]}</b>}</a>)}
        </nav>
        <div className="adm-out"><button onClick={cambiarTema} aria-label={tema === 'claro' ? 'Pasar a oscuro' : 'Pasar a claro'}><Icon name="luz" size={20} /><span>{tema === 'claro' ? 'Oscuro' : 'Claro'}</span></button><a href={href()}><Icon name="eye" size={20} /><span>Ver la tienda</span></a><button onClick={leave}><Icon name="out" size={20} /><span>Salir</span></button></div>
      </aside>
      <main key={sec}>
        {DEMO && <p className="demo">Vista previa: los productos son de ejemplo y lo que cambies queda guardado solo en este navegador.</p>}
        {error ? <div className="box void"><h2>No se pudieron cargar los datos</h2><p>{error}</p><button className="b" onClick={refresh}>Probar de nuevo</button></div>
          : !data ? <Esqueleto />
          : sec === 'pedidos' ? <Orders d={data} open={det} /> : sec === 'productos' ? <Products d={data} open={det} /> : sec === 'categorias' ? <Categories d={data} />
          : sec === 'consultas' ? <Inquiries d={data} /> : sec === 'ajustes' ? <SettingsView d={data} /> : <Overview d={data} />}
      </main>
      {data && <Finder d={data} open={busca} close={() => setBusca(false)} extra={extra} />}
      <Confirm />
    </div>
  );
}
