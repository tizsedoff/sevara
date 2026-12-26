import { useEffect, useState, type FormEvent } from 'react';
import { api, DEMO } from '../data';
import { wa } from '../lib/format';
import { reduced, useVisto } from '../lib/hooks';
import { href } from '../store/router';
import { useShop } from '../store/shop';

/** Lleva al formulario para pedir algo que no está en el catálogo. */
export function pedir() {
  document.getElementById('pedir')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
  setTimeout(() => document.getElementById('q-text')?.focus({ preventScroll: true }), reduced() ? 0 : 700);
}

const PASOS = [
  ['Elegís', 'Recorré la línea o buscá en el catálogo, y sumá lo que te guste.'],
  ['Nos dejás tus datos', 'Nombre y WhatsApp. En la web no se paga nada.'],
  ['Lo cerramos por WhatsApp', 'Te confirmamos el stock, el envío y cómo pagar.'],
];
/** Cómo se compra: tres pasos parados sobre la línea, que se dibuja al llegar. */
export function Pasos() {
  const [ref, visto] = useVisto<HTMLElement>('0px 0px -24% 0px');
  return (
    <section ref={ref} className={'pasos' + (visto ? ' vio' : '')} aria-labelledby="pasos-t">
      <h2 id="pasos-t" className="big">Cómo comprás</h2>
      <ol>{PASOS.map(([t, d], i) => <li key={t} style={{ '--i': i } as object}><b aria-hidden="true">{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}</ol>
      <a className="act" href={href('catalogo')}>Ver el catálogo</a>
    </section>
  );
}

/** La marca, parada sobre la línea y reflejada, con una luz que sigue al puntero. */
function Firma({ t }: { t: string }) {
  const [ref, visto] = useVisto<HTMLDivElement>('0px 0px -12% 0px');
  useEffect(() => {
    const e = ref.current!; let x = 0, id = 0;
    const medir = () => e.querySelectorAll('span').forEach((s) => s.style.setProperty('--l', s.offsetLeft - e.offsetLeft + 'px')); // cada letra sabe dónde cae la luz
    medir(); document.fonts?.ready.then(medir); const ro = new ResizeObserver(medir); ro.observe(e); if (reduced()) return () => ro.disconnect();
    const f = (v: PointerEvent) => { x = v.clientX; id ||= requestAnimationFrame(() => { id = 0; e.style.setProperty('--x', x - e.getBoundingClientRect().left + 'px'); }); };
    const pie = e.closest('footer')!; pie.addEventListener('pointermove', f); return () => { ro.disconnect(); pie.removeEventListener('pointermove', f); cancelAnimationFrame(id); };
  }, []);
  const letras = [...t.toUpperCase()].map((l, i) => <span key={i} style={{ '--i': i } as object}>{l}</span>);
  return <div className={'firma' + (visto ? ' vio' : '')} ref={ref} aria-hidden="true" style={{ '--n': t.length } as object}><p>{letras}</p><p>{letras}</p></div>;
}

/** El cierre de todas las páginas: pedir algo que no está, preguntas y contacto. */
export default function End() {
  const { settings: s } = useShop().site!;
  const [f, setF] = useState({ text: '', name: '', contact: '' }), [st, setSt] = useState<'' | 'busy' | 'ok'>(''), [err, setErr] = useState('');
  const send = async (e: FormEvent) => { e.preventDefault(); setSt('busy'); setErr(''); try { await api.inquiry(f); setSt('ok'); setF({ text: '', name: '', contact: '' }); } catch (x) { setSt(''); setErr((x as Error).message); } };
  const inp = (k: 'text' | 'name' | 'contact', l: string) => <label htmlFor={'q-' + k}>{l}<input id={'q-' + k} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>;
  return (
    <footer className="end">
      <section id="pedir">
        <div><h2 className="big">¿No está lo que buscás?</h2><p>Contanos qué es y te decimos si lo podemos conseguir y a qué precio.</p>
          {s.whatsapp && <a className="act hueco" href={wa(s.whatsapp, 'Hola, estoy buscando un producto que no vi en la web.')} target="_blank" rel="noopener">Escribir por WhatsApp</a>}</div>
        {st === 'ok' ? <p className="big gracias" role="status">Recibimos tu consulta. Te respondemos al contacto que dejaste.</p>
          : <form onSubmit={send}>{inp('text', '¿Qué estás buscando?')}{inp('name', 'Tu nombre')}{inp('contact', 'WhatsApp o email')}{err && <p className="error" role="alert">{err}</p>}<button className="act oro" disabled={st === 'busy'}>{st === 'busy' ? 'Enviando…' : 'Pedir que lo busquen'}</button></form>}
      </section>
      <section className="asks"><h2 className="big">Preguntas</h2>
        <div>{s.faq.map((q) => <details key={q.q} name="p"><summary>{q.q}</summary><p>{q.a}</p></details>)}</div>
      </section>
      <Firma t={s.storeName} />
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
