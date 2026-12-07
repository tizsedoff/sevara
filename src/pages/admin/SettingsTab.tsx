import { useEffect, useState, type FormEvent } from 'react';
import { api, AuthError } from '../../api';
import { useSite } from '../../site';
import type { Settings } from '../../types';

export default function SettingsTab({ onLogout }: { onLogout: () => void }) {
  const { settings, reload } = useSite();
  const [s, setS] = useState<Settings>(settings);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(() => setS(settings), [settings]);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => setS((x) => ({ ...x, [k]: v }));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(''); setErr('');
    try {
      await api.saveSettings(s);
      reload();
      setMsg('Cambios guardados.');
    } catch (x) {
      if (x instanceof AuthError) onLogout(); else setErr((x as Error).message);
    }
  };

  const changePw = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(''); setPwErr('');
    try {
      await api.changePassword(cur, next);
      setCur(''); setNext('');
      setPwMsg('Contraseña actualizada.');
    } catch (x) {
      if (x instanceof AuthError) onLogout(); else setPwErr((x as Error).message);
    }
  };

  return (
    <div className="settings">
      <form className="aform" onSubmit={save}>
        <h2>Datos de la tienda</h2>
        <label>Nombre de la tienda
          <input value={s.storeName} onChange={(e) => set('storeName', e.target.value)} required maxLength={60} />
        </label>
        <label>WhatsApp (con código de país, solo números)
          <input value={s.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="5493755123456" inputMode="numeric" />
        </label>
        {!s.whatsapp && <p className="hint">Sin WhatsApp cargado, los botones “Consultar” no aparecen en la tienda.</p>}
        <label>Email de contacto (opcional)
          <input type="email" value={s.email} onChange={(e) => set('email', e.target.value)} />
        </label>
        <label>Instagram (opcional, sin @)
          <input value={s.instagram} onChange={(e) => set('instagram', e.target.value)} />
        </label>
        <label>Título de la portada (primera línea)
          <input value={s.heroTitle} onChange={(e) => set('heroTitle', e.target.value)} maxLength={60} />
        </label>
        <label>Título de la portada (segunda línea, en dorado)
          <input value={s.heroAccent} onChange={(e) => set('heroAccent', e.target.value)} maxLength={60} />
        </label>
        <label>Texto debajo del título
          <textarea rows={3} value={s.heroText} onChange={(e) => set('heroText', e.target.value)} maxLength={220} />
        </label>
        <label>Aviso arriba de la tienda (opcional)
          <input value={s.notice} onChange={(e) => set('notice', e.target.value)} placeholder="Ej: Envíos a todo el país" maxLength={140} />
        </label>
        {err && <p className="msg err">{err}</p>}
        {msg && <p className="msg ok">{msg}</p>}
        <div className="acts"><button className="btn" type="submit">Guardar cambios</button></div>
      </form>

      <form className="aform" onSubmit={changePw}>
        <h2>Cambiar contraseña</h2>
        <label>Contraseña actual
          <input type="password" value={cur} onChange={(e) => setCur(e.target.value)} required autoComplete="current-password" />
        </label>
        <label>Contraseña nueva (mínimo 8 caracteres)
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} autoComplete="new-password" />
        </label>
        {pwErr && <p className="msg err">{pwErr}</p>}
        {pwMsg && <p className="msg ok">{pwMsg}</p>}
        <div className="acts"><button className="btn" type="submit">Cambiar contraseña</button></div>
      </form>
    </div>
  );
}
