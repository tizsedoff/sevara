import { api } from '../data';
import Icon from '../components/Icon';
import { ago, wa } from '../lib/format';
import type { Panel } from '../types';
import { run } from './store';

export default function Inquiries({ d }: { d: Panel }) {
  return (
    <>
      <header className="page-h"><h1>Consultas</h1></header>
      {!d.inquiries.length ? <div className="box void"><p>Las consultas que manden desde la web aparecen acá.</p></div> : (
        <ul className="inq">{d.inquiries.map((c) => {
          const mail = c.contact.includes('@'), txt = `Hola ${c.name.split(' ')[0]}, te escribimos de ${d.settings.storeName} por tu consulta.`;
          return (
            <li key={c.id} className={'box' + (c.read ? '' : ' new')}>
              <h2>{c.name}{!c.read && <span className="st nuevo">Sin leer</span>}</h2><p className="mut">{c.contact}, {ago(c.createdAt)}</p><p className="t">{c.text}</p>
              <div className="acts"><a className="b dark" href={mail ? `mailto:${c.contact}?body=${encodeURIComponent(txt)}` : wa(c.contact, txt)} target="_blank" rel="noopener" onClick={() => { if (!c.read) run(() => api.readInquiry(c.id, true), ''); }}><Icon name="chat" size={18} />{mail ? 'Responder por email' : 'Responder por WhatsApp'}</a>
                <button className="b" onClick={() => run(() => api.readInquiry(c.id, !c.read), '')}>{c.read ? 'Marcar sin leer' : 'Marcar como leída'}</button></div>
            </li>);
        })}</ul>)}
    </>
  );
}
