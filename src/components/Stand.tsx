import type { MouseEvent } from 'react';
import type { Product } from '../types';
import { money, off, junto } from '../lib/format';
import { href } from '../store/router';
import Photo from './Photo';
import Sumar from './Sumar';

/** Un producto parado sobre la línea. Es la única forma en que la tienda muestra productos. */
export default function Stand({ p, eager }: { p: Product; eager?: boolean }) {
  const mark = (e: MouseEvent) => { 
    // la foto tocada viaja hasta la ficha; si ya había una abierta, le cede el nombre
    document.querySelectorAll<HTMLElement>('.photo').forEach((x) => { x.style.viewTransitionName = x.closest('.ficha') ? 'none' : ''; });
    const i = e.currentTarget.querySelector<HTMLElement>('.photo'); if (i) i.style.viewTransitionName = 'foto';
  };
  return (
    <article className={'stand' + (p.stock ? '' : ' out')} style={{ '--vt': 'p-' + p.id } as object}>
      <a href={href('producto', p.id)} onClick={mark}>
        <span className="stand-p"><Photo src={p.images[0]} eager={eager} />{p.images[1] && <Photo src={p.images[1]} className="alt" />}</span>
        <span className="stand-r" aria-hidden="true"><i><Photo src={p.images[0]} eager={eager} /></i></span>
        <h3>{junto(p.name)}</h3>
      </a>
      <p><span>{money(p.price)}{off(p) > 0 && <s>{money(p.oldPrice)}</s>}</span>{p.stock ? <Sumar p={p} className="" label={`Sumar ${p.name} al pedido`}>Sumar</Sumar> : <em>Sin stock</em>}</p>
    </article>
  );
}
