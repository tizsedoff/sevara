import { useState } from 'react';
import { asset, isCutout } from '../lib/image';
import { Mark } from './Logo';

/** Foto de producto. Sin foto, o si no carga, queda el isotipo. */
export default function Photo({ src, alt = '', eager = false, className = '' }: { src?: string; alt?: string; eager?: boolean; className?: string }) {
  const [bad, setBad] = useState('');
  if (!src || bad === src) return <span className={'photo empty ' + className}><Mark size={56} /></span>;
  return (
    <img className={`photo ${isCutout(src) ? 'cut' : 'full'} ${className}`} src={asset(src)} alt={alt} width={900} height={900}
      loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={() => setBad(src)} />
  );
}
