'use client';
import { useSite } from '@/lib/site';

export default function Partners({ kind, title }) {
  const list = useSite().partners[kind] || [];
  if (!list.length) return null;
  return (
    <div className="partners">
      {title && <div className="eyebrow center">{title}</div>}
      <div className="plist">{list.map((p) => <div className="plogo" key={p.name}>{p.logo ? <img src={p.logo} alt={p.name} /> : <span>{p.name}</span>}</div>)}</div>
    </div>
  );
}
