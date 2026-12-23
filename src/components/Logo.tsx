import type { Settings } from '../types';
import { asset } from '../lib/image';

export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
      <circle cx="50" cy="50" r="46" />
      <ellipse cx="50" cy="50" rx="22" ry="46" />
      <path d="M4 50h92M12 28q38 12 76 0M12 72q38-12 76 0" />
      <path d="M66 22C40 14 30 34 50 46s10 38-18 32" strokeWidth="5" />
    </svg>
  );
}
export default function Logo({ s }: { s: Settings }) {
  if (s.logo) return <img className="logo-img" src={asset(s.logo)} alt={s.storeName} />;
  return <span className="logo"><Mark /><span>{s.storeName}</span></span>;
}
