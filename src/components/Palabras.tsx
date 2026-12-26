import { Fragment } from 'react';
import { junto } from '../lib/format';

/** Un título que entra palabra por palabra, como si saliera de atrás de la línea. */
export default function Palabras({ t }: { t: string }) {
  return <>{t.split(' ').map((w, i) => <Fragment key={i + w}>{i > 0 && ' '}<span className="w"><span style={{ '--i': i } as object}>{junto(w)}</span></span></Fragment>)}</>;
}
