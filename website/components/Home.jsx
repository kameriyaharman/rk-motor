'use client';
import { Ic } from '@/components/Icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import { useSite, waLink } from '@/lib/site';
import VehicleCard from './VehicleCard';
import Emi from './Emi';
import Partners from './Partners';
import { CountUp } from './Motion';

export function HeroStats() {
  const site = useSite();
  const s = site.settings;
  return (
    <div className="stats">
      <div><b><CountUp value={s.stat_delivered} /></b><small>Vehicles delivered</small></div>
      <div><b><CountUp value={site.stats.in_stock ?? '—'} /></b><small>Vehicles in stock</small></div>
      <div><b><CountUp value={`${s.stat_rc_days} days`} /></b><small>Guaranteed RC transfer</small></div>
      <div><b><CountUp value={site.partners.finance.length} /></b><small>Finance partners</small></div>
    </div>
  );
}

export function QuickSearch() {
  const router = useRouter();
  const [q, setQ] = useState({ type: '', brand: '', budget: '', year: '' });
  const go = () => {
    const p = new URLSearchParams();
    if (q.type) p.set('type', q.type);
    if (q.brand) p.set('brand', q.brand);
    if (q.budget) { const [a, b] = q.budget.split('-'); p.set('min_price', a); if (b) p.set('max_price', b); }
    if (q.year) p.set('year_from', q.year);
    router.push('/vehicles/?' + p.toString());
  };
  return (
    <div className="search-bar" style={{ marginTop: 0 }}>
      <label>Vehicle type<select value={q.type} onChange={(e) => setQ({ ...q, type: e.target.value })}><option value="">Bike / Scooty</option><option>Bike</option><option>Scooty</option></select></label>
      <label>Brand<select value={q.brand} onChange={(e) => setQ({ ...q, brand: e.target.value })}><option value="">All brands</option>{['Royal Enfield', 'KTM', 'Honda', 'Yamaha', 'Hero', 'Bajaj', 'TVS', 'Suzuki'].map((b) => <option key={b}>{b}</option>)}</select></label>
      <label>Budget<select value={q.budget} onChange={(e) => setQ({ ...q, budget: e.target.value })}><option value="">Any budget</option><option value="0-50000">Under ₹50,000</option><option value="50000-75000">₹50,000 – ₹75,000</option><option value="75000-100000">₹75,000 – ₹1,00,000</option><option value="100000-150000">₹1,00,000 – ₹1,50,000</option><option value="150000">Above ₹1,50,000</option></select></label>
      <label>Year<select value={q.year} onChange={(e) => setQ({ ...q, year: e.target.value })}><option value="">Any year</option><option value="2023">2023 & newer</option><option value="2021">2021 & newer</option><option value="2019">2019 & newer</option></select></label>
      <button className="btn red" onClick={go}><Ic n="search" /> Search vehicles</button>
    </div>
  );
}

export function FreshArrivals() {
  const [tab, setTab] = useState('');
  const [rows, setRows] = useState(null);
  useEffect(() => {
    const q = tab === 'under70' ? { max_price: 70000 } : tab ? { type: tab } : {};
    get('public/vehicles', { ...q, per_page: 8 }).then((r) => setRows(r.rows)).catch(() => setRows([]));
  }, [tab]);
  return (
    <>
      <div className="head-row">
        <div><div className="eyebrow">In the showroom</div><h2>Fresh arrivals this week</h2></div>
        <div className="chips">{[['', 'All'], ['Bike', 'Bikes'], ['Scooty', 'Scooty'], ['under70', 'Under ₹70k']].map(([v, l]) => <button key={v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}>{l}</button>)}</div>
      </div>
      {rows === null ? <p className="muted">Loading vehicles…</p> : rows.length ? <div className="vgrid">{rows.map((v) => <VehicleCard key={v.id} v={v} />)}</div> : <p className="muted">New stock is arriving — call us for the latest vehicles.</p>}
      <p className="center" style={{ marginTop: 24 }}><Link href="/vehicles/" className="btn ghost">View all vehicles →</Link></p>
    </>
  );
}

export function OfferBar() {
  const s = useSite().settings;
  if (!s.offer_title) return null;
  return (
    <div className="offer"><div><h3><Ic n="gift" size={22} /> {s.offer_title}</h3><p>{s.offer_text}</p></div><Link href="/sell-exchange/" className="btn">Get price for my bike</Link></div>
  );
}

export function Handovers() {
  const [g, setG] = useState([]);
  useEffect(() => { get('public/gallery').then((x) => setG(x.filter((i) => i.category === 'Handovers' && i.url).slice(0, 4))).catch(() => {}); }, []);
  if (!g.length) return null;
  return (
    <section><div className="wrap">
      <div className="head-row"><div><div className="eyebrow">Recent handovers</div><h2>The best part is the handover</h2></div><Link href="/gallery/" className="btn ghost">See gallery →</Link></div>
      <div className="vgrid">{g.map((x) => <div className="vcard" key={x.id}><div className="vimg"><img src={x.url} alt={x.caption || 'Vehicle handover at BK Motors'} loading="lazy" /></div>{x.caption && <div className="vbody">{x.caption}</div>}</div>)}</div>
    </div></section>
  );
}

export function SellCta() {
  const site = useSite();
  const c = site.content.sell_cta;
  return (
    <div className="offer" style={{ background: 'linear-gradient(90deg,#1d1d24,#2a0d12)', border: '1px solid var(--line)' }}>
      <div><h3>{c.title}</h3><p className="muted">{c.text}</p></div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><Link href="/sell-exchange/" className="btn red">Get price for my bike</Link><a href={waLink(site, 'Hi BK Motors, I want to sell my vehicle.')} className="btn" target="_blank" rel="noreferrer"><Ic n="whatsapp" className="wa" /> WhatsApp us</a></div>
    </div>
  );
}

export function FinanceSection() {
  const c = useSite().content.finance;
  return (
    <section className="alt" style={c.image ? { background: `linear-gradient(90deg, rgba(17,17,21,.97), rgba(17,17,21,.9)), url(${c.image}) center / cover` } : undefined}><div className="wrap two">
      <div>
        <div className="eyebrow">{c.eyebrow}</div><h2>{c.title}</h2>
        <p className="muted">{c.text}</p>
        <Partners kind="finance" title="Our finance partners" />
        <Partners kind="insurance" title="Our insurance partners" />
      </div>
      <Emi />
    </div></section>
  );
}

export { Emi, Partners };
