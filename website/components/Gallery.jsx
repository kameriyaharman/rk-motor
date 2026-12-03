'use client';
import { Ic } from '@/components/Icons';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';

export default function Gallery() {
  const [items, setItems] = useState(null);
  const [cat, setCat] = useState('All');
  useEffect(() => { get('public/gallery').then(setItems).catch(() => setItems([])); }, []);
  const list = (items || []).filter((g) => cat === 'All' || g.category === cat);
  return (
    <>
      <div className="chips">{['All', 'Handovers', 'Showroom', 'Videos'].map((c) => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
      {items === null ? <p className="muted">Loading…</p> : list.length === 0 ? <p className="muted">Photos coming soon.</p> : (
        <div className="ggrid">
          {list.map((g) => g.url ? (
            <a key={g.id} href={g.url} target="_blank" rel="noreferrer"><img src={g.url} alt={g.caption || 'BK Motors'} loading="lazy" />{g.caption && <div className="cap">{g.caption}</div>}</a>
          ) : (
            <a key={g.id} href={g.video_url} target="_blank" rel="noreferrer" style={{ padding: 30, textAlign: 'center' }}><Ic n="play" /> Watch video{g.caption && <div className="cap">{g.caption}</div>}</a>
          ))}
        </div>
      )}
    </>
  );
}
