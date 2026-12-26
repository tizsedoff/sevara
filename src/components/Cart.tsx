import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../data';
import { money, orderText, wa } from '../lib/format';
import { useDialog } from '../lib/hooks';
import { href } from '../store/router';
import { clearCart, count, loadSite, setQty, show, useShop } from '../store/shop';
import type { OrderItem } from '../types';
import { Mark } from './Logo';
import Photo from './Photo';

export function Stepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <span className="stepper" role="group" aria-label={'Cantidad de ' + label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Restar uno">−</button><output>{value}</output><button type="button" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Sumar uno">+</button>
    </span>
  );
}
const DATOS = 'sevara_datos';
const recordar = () => { try { return JSON.parse(localStorage.getItem(DATOS) || '{}'); } catch { return {}; } };

export default function Cart() {
  const { site, cart, panel } = useShop(), open = panel === 'cart', ref = useDialog(open, () => show(''));
  const [step, setStep] = useState<'list' | 'form' | 'done'>('list'), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ number: number; text: string } | null>(null), [f, setF] = useState(() => ({ name: '', phone: '', city: '', note: '', ...recordar() }));
  useEffect(() => { if (open && step === 'done') setStep('list'); if (open) setErr(''); }, [open]);
  if (!site) return null;
  const lines = cart.map((l) => ({ l, p: site.products.find((x) => x.id === l.id)! })).filter((x) => x.p), total = lines.reduce((a, { l, p }) => a + l.qty * p.price, 0);
  const send = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api.order({ ...f, items: lines.map(({ l }) => ({ id: l.id, qty: l.qty, color: l.color })) });
      const items = lines.map(({ l, p }) => ({ id: p.id, name: p.name, color: l.color, qty: l.qty, price: p.price })) as OrderItem[];
      setSent({ number: r.number, text: orderText({ ...f, number: r.number, items, total: r.total }) });
      try { localStorage.setItem(DATOS, JSON.stringify({ name: f.name, phone: f.phone, city: f.city })); } catch { /* sigue igual */ }
      setStep('done'); clearCart(); loadSite();
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const inp = (k: 'name' | 'phone' | 'city' | 'note', label: string, extra: object = {}) => <label htmlFor={'p-' + k}>{label}<input id={'p-' + k} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...extra} /></label>;
  return (
    <div className={'sheet' + (open ? ' open' : '')} aria-hidden={!open} inert={!open}>
      <button className="veil" onClick={() => show('')} aria-label="Cerrar" tabIndex={-1} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label="Tu pedido" ref={ref} tabIndex={-1}>
        <header><h2>{step === 'done' ? 'Listo' : step === 'form' ? 'Tus datos' : 'Pedido'}</h2><button onClick={() => (step === 'form' ? setStep('list') : show(''))}>{step === 'form' ? 'Volver' : 'Cerrar'}</button></header>
        {step === 'done' && sent ? (
          <div className="body"><span className="traza"><Mark size={96} /></span><p className="big">Recibimos tu pedido. Es el número {sent.number}.</p><p>Te escribimos para confirmar el stock, el envío y cómo pagar.</p>
            {site.settings.whatsapp ? <a className="act" href={wa(site.settings.whatsapp, sent.text)} target="_blank" rel="noopener">Mandarlo por WhatsApp</a> : <button className="act" onClick={() => show('')}>Seguir mirando</button>}</div>
        ) : !lines.length ? (
          <div className="body"><p className="big">Todavía no sumaste nada.</p><a className="act" href={href('catalogo')} onClick={() => show('')}>Ver el catálogo</a></div>
        ) : step === 'list' ? (
          <><ul className="body">{lines.map(({ l, p }) => <li key={l.id + l.color}><a href={href('producto', p.id)} onClick={() => show('')}><Photo src={p.images[0]} /></a><div><h3>{p.name}{l.color && <span>, {l.color.toLowerCase()}</span>}</h3><Stepper value={l.qty} max={p.stock} label={p.name} onChange={(n) => setQty(l, n)} /></div><strong>{money(p.price * l.qty)}</strong></li>)}</ul>
            <footer><p><span>Total sin envío</span><strong>{money(total)}</strong></p><button className="act" onClick={() => setStep('form')}>Continuar</button></footer></>
        ) : (
          <form onSubmit={send}><div className="body">
            {inp('name', 'Nombre y apellido', { required: true, autoComplete: 'name', 'data-autofocus': true })}
            {inp('phone', 'WhatsApp con código de área', { required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
            {inp('city', 'Ciudad', { autoComplete: 'address-level2' })}{inp('note', 'Algo que tengamos que saber (opcional)')}
            <p className="dim">Acá no se paga nada. Lo cerramos por WhatsApp.</p>{err && <p className="error" role="alert">{err}</p>}</div>
            <footer><p><span>{count(cart)} {count(cart) === 1 ? 'producto' : 'productos'}</span><strong>{money(total)}</strong></p><button className="act" disabled={busy}>{busy ? 'Enviando…' : 'Enviar pedido'}</button></footer></form>
        )}
      </div>
    </div>
  );
}
