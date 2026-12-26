import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../data';
import Icon from '../components/Icon';
import { asset, prepareImage } from '../lib/image';
import { toast } from '../store/shop';
import type { Panel, Settings } from '../types';
import { activar, desactivar, probar, useAvisos, type Aviso } from './avisos';
import { run } from './store';

const TEXTO: Record<Aviso, string> = {
  mirando: 'Mirando este equipo…',
  si: 'Este equipo recibe una notificación por cada pedido, aunque tengas la web cerrada.',
  no: 'Recibí una notificación en este equipo cada vez que entra un pedido, aunque tengas la web cerrada. Podés activarlo en varios equipos.',
  instalar: 'En iPhone, primero agregá el panel a la pantalla de inicio: tocá Compartir, después Agregar a inicio, y abrilo desde ese ícono. Hace falta iOS 16.4 o más nuevo.',
  bloqueado: 'Las notificaciones de esta web están bloqueadas en este navegador. Permitilas desde el candado de la barra de direcciones y volvé a cargar la página.',
  nada: 'Este navegador no recibe notificaciones. Probá con Chrome, Edge o Firefox.',
};
function Avisos() {
  const { estado, equipos, ocupado } = useAvisos();
  return (
    <fieldset className="box s12 avisos"><legend>Avisos de pedidos</legend>
      <div><p>{TEXTO[estado]}</p>{equipos.length > 0 && <p className="mut">Con avisos: {equipos.map((e) => e.nombre).join(', ')}.</p>}</div>
      <div className="acts">{estado === 'no' && <button type="button" className="b dark" disabled={ocupado} onClick={activar}>{ocupado ? 'Activando…' : 'Activar en este equipo'}</button>}
        {estado === 'si' && <><button type="button" className="b" disabled={ocupado} onClick={probar}>Mandar una prueba</button><button type="button" className="b" disabled={ocupado} onClick={desactivar}>Desactivar</button></>}</div>
    </fieldset>
  );
}

const leer = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
/** Cómo anda el 3D de la tienda en este equipo, y la opción de fijar la calidad. No cambia lo que ven los clientes. */
function Tresde() {
  const [c, setC] = useState(() => leer('sevara_calidad')), [m] = useState<{ n: number; fps: number } | null>(() => { try { return JSON.parse(leer('sevara_medida')); } catch { return null; } });
  const poner = (v: string) => { try { if (v) localStorage.setItem('sevara_calidad', v); else localStorage.removeItem('sevara_calidad'); } catch { /* sin memoria: queda automática */ } setC(v); };
  return (
    <fieldset className="box s12 avisos"><legend>El 3D en este equipo</legend>
      <div><p>{m ? `La última vez anduvo a ${m.fps} cuadros por segundo, en calidad ${['baja', 'media', 'alta'][m.n]}.` : 'Abrí la tienda unos segundos en este equipo y acá vas a ver qué tan fluida anda.'}</p>
        <p className="mut">En automática, la calidad baja sola en los equipos que no llegan. Lo que elijas acá vale para este equipo, no para tus clientes.</p></div>
      <div className="seg" role="group" aria-label="Calidad del 3D">{[['', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']].map(([v, t]) => <button key={v} type="button" aria-pressed={c === v} onClick={() => poner(v)}>{t}</button>)}</div>
    </fieldset>
  );
}

export default function SettingsView({ d }: { d: Panel }) {
  const [f, setF] = useState<Settings>(d.settings), [busy, setBusy] = useState(false), [pw, setPw] = useState({ current: '', next: '' });
  const logo = useRef<HTMLInputElement>(null);
  useEffect(() => setF(d.settings), [d]);
  const put = (x: Partial<Settings>) => setF((o) => ({ ...o, ...x }));
  const sucio = JSON.stringify(f) !== JSON.stringify(d.settings);
  const save = async (e?: FormEvent) => { e?.preventDefault(); setBusy(true); await run(() => api.saveSettings(f), 'Ajustes guardados', true); setBusy(false); };
  const inp = (k: 'storeName' | 'whatsapp' | 'email' | 'instagram' | 'notice' | 'heroTitle' | 'heroText', label: string, x: object = {}, hint = '') => <label htmlFor={'s-' + k}>{label}<input id={'s-' + k} value={f[k]} onChange={(e) => put({ [k]: e.target.value })} {...x} />{hint && <small>{hint}</small>}</label>;
  return (
    <form className="setts" onSubmit={save}>
      <header className="page-h"><h1>Ajustes</h1><div className="acts">{sucio && <button type="button" className="b" onClick={() => setF(d.settings)}>Descartar</button>}<button className="b dark" disabled={!sucio || busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button></div></header>
      <div className="g">
        <Avisos />
        <fieldset className="box s6"><legend>Contacto</legend>
          {inp('whatsapp', 'WhatsApp', { inputMode: 'tel', placeholder: '5493515550123' }, 'Con código de país y área, sin espacios. Los pedidos te llegan acá.')}
          {inp('instagram', 'Instagram', { placeholder: 'sevara' })}{inp('email', 'Email', { type: 'email' })}</fieldset>
        <fieldset className="box s6"><legend>Tienda</legend>
          {inp('storeName', 'Nombre', { required: true })}
          <label htmlFor="s-cur">Moneda de los precios<select id="s-cur" value={f.currency} onChange={(e) => put({ currency: e.target.value as Settings['currency'] })}><option value="USD">Dólares (US$)</option><option value="ARS">Pesos ($)</option></select></label>
          <div className="lg"><span>Logo</span><div>{f.logo ? <img src={asset(f.logo)} alt="Logo actual" /> : <p className="mut">Se usa el isotipo de SEVARA.</p>}<button type="button" className="b" onClick={() => logo.current?.click()}>{f.logo ? 'Cambiar' : 'Subir otro logo'}</button>{f.logo && <button type="button" className="b" onClick={() => put({ logo: '' })}>Quitar</button>}</div>
            <input ref={logo} id="s-logo" type="file" accept="image/png,image/webp,image/jpeg" hidden onChange={async (e) => { const x = e.target.files?.[0]; if (x) try { put({ logo: await api.upload(await prepareImage(x, 600)) }); } catch (err) { toast((err as Error).message); } }} /></div></fieldset>
        <fieldset className="box s12"><legend>Portada</legend>
          <div className="f2">{inp('heroTitle', 'Título', { maxLength: 60 })}{inp('heroText', 'Texto', { maxLength: 200 })}</div>
          {inp('notice', 'Aviso arriba de todo (opcional)', { maxLength: 140, placeholder: 'Envío gratis en Córdoba capital' })}</fieldset>
        <fieldset className="box s8"><legend>Preguntas frecuentes</legend>
          {f.faq.map((q, i) => <div className="qa" key={i}><div><input id={'fq' + i} aria-label="Pregunta" value={q.q} onChange={(e) => put({ faq: f.faq.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })} placeholder="Pregunta" /><textarea id={'fa' + i} aria-label="Respuesta" rows={2} value={q.a} onChange={(e) => put({ faq: f.faq.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)) })} placeholder="Respuesta" /></div><button type="button" className="ico" onClick={() => put({ faq: f.faq.filter((_, k) => k !== i) })} aria-label="Quitar pregunta"><Icon name="close" size={20} /></button></div>)}
          <button type="button" className="b" onClick={() => put({ faq: [...f.faq, { q: '', a: '' }] })}><Icon name="plus" size={18} />Agregar pregunta</button></fieldset>
        <fieldset className="box s4"><legend>Contraseña del panel</legend>
          <label htmlFor="s-pw1">Actual<input id="s-pw1" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></label>
          <label htmlFor="s-pw2">Nueva, 8 caracteres o más<input id="s-pw2" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></label>
          <button type="button" className="b" disabled={!pw.current || pw.next.length < 8} onClick={async () => { if (await run(() => api.password(pw.current, pw.next), 'Contraseña cambiada')) setPw({ current: '', next: '' }); }}>Cambiar contraseña</button></fieldset>
        <Tresde />
      </div>
    </form>
  );
}
