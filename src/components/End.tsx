import { useState, type FormEvent } from 'react';
import { api, DEMO } from '../data';
import { wa } from '../lib/format';
import { href } from '../store/router';
import { useShop } from '../store/shop';

/** El cierre de todas las páginas: cómo se compra, preguntas, pedir algo y contacto. */
export default function End() {
  const { settings: s } = useShop().site!;
  const [f, setF] = useState({ text: '', name: '', contact: '' }), [st, setSt] = useState<'' | 'busy' | 'ok'>(''), [err, setErr] = useState('');
  const send = async (e: FormEvent) => { e.preventDefault(); setSt('busy'); setErr(''); try { await api.inquiry(f); setSt('ok'); setF({ text: '', name: '', contact: '' }); } catch (x) { setSt(''); setErr((x as Error).message); } };
  const inp = (k: 'text' | 'name' | 'contact', l: string) => <label htmlFor={'q-' + k}>{l}<input id={'q-' + k} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <footer className="end">
      <p className="big">Armás el pedido acá y lo cerramos por WhatsApp. En la web no se paga nada.</p>
      <div className="asks">
        {s.faq.map((q) => <details key={q.q} name="p"><summary>{q.q}</summary><p>{q.a}</p></details>)}
        <details name="p" id="pedir"><summary>Pedir algo que no está en el catálogo</summary>
          {st === 'ok' ? <p role="status">Recibimos tu consulta. Te respondemos al contacto que dejaste.</p> : <form onSubmit={send}>{inp('text', '¿Qué estás buscando?')}{inp('name', 'Tu nombre')}{inp('contact', 'WhatsApp o email')}{err && <p className="error" role="alert">{err}</p>}<button className="act" disabled={st === 'busy'}>{st === 'busy' ? 'Enviando…' : 'Enviar'}</button></form>}</details>
      </div>
      <p className="last">
        <span>{s.storeName} {new Date().getFullYear()}</span>
        {s.whatsapp && <a href={wa(s.whatsapp, 'Hola')} target="_blank" rel="noopener">WhatsApp</a>}
        {s.instagram && <a href={'https://instagram.com/' + s.instagram} target="_blank" rel="noopener">Instagram</a>}
        {s.email && <a href={'mailto:' + s.email} target="_blank" rel="noopener">{s.email}</a>}
        <a href={href('admin')}>Administrar</a>
        {DEMO && <span>Vista previa con productos, precios y stock de ejemplo</span>}
      </p>
    </footer>
  );
}
