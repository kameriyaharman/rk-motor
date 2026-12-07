'use client';
import { BUDGETS } from '@/lib/budgets';
import { Ic } from '@/components/Icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { get } from '@/lib/api';
import VehicleCard from './VehicleCard';

const KEYS = ['type', 'brand', 'min_price', 'max_price', 'year_from', 'year_to', 'km_min', 'km_max', 'owner', 'payment', 'search', 'sort', 'page'];

export default function Vehicles() {
  const sp = useSearchParams();
  const router = useRouter();
  const q = Object.fromEntries(KEYS.map((k) => [k, sp.get(k) || '']));
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [search, setSearch] = useState(q.search);
  const [open, setOpen] = useState(false);
  const key = sp.toString();
  useEffect(() => { setData(null); get('public/vehicles', { ...q, per_page: 12 }).then(setData).catch((e) => setErr(e.message)); /* eslint-disable-next-line */ }, [key]);

  const set = (patch) => {
    const n = { ...q, ...patch };
    if (!('page' in patch)) n.page = '';
    const p = new URLSearchParams();
    Object.entries(n).forEach(([k, v]) => v && p.set(k, v));
    router.push('/vehicles/?' + p.toString(), { scroll: false });
  };
  const brands = q.brand ? q.brand.split(',') : [];
  const toggleBrand = (b) => set({ brand: (brands.includes(b) ? brands.filter((x) => x !== b) : [...brands, b]).join(',') });
  const radio = (k, v, label) => <label className="ck" key={k + v}><input type="radio" name={k} checked={q[k] === v} onChange={() => set({ [k]: v })} />{label}</label>;
  const pages = data ? Math.ceil(data.total / data.per_page) : 1;
  const page = Number(q.page) || 1;

  return (
    <div className="wrap listing">
      <aside className={'filters' + (open ? '' : ' closed')}>
        <button className="btn full" style={{ marginBottom: 10 }} onClick={() => setOpen(!open)}><Ic n="filters" /> Filters {open ? '▲' : '▼'}</button>
        <div className="fbody">
          <h5>Vehicle type</h5>
          {radio('type', '', 'All')}{(data?.facets.types || []).map((t) => radio('type', t.name, `${t.name} (${t.n})`))}
          <h5>Brand</h5>
          {(data?.facets.brands || []).map((b) => <label className="ck" key={b.name}><input type="checkbox" checked={brands.includes(b.name)} onChange={() => toggleBrand(b.name)} />{b.name} ({b.n})</label>)}
          <h5>Budget (₹)</h5>
          <label className="ck"><input type="radio" name="budget" checked={!q.min_price && !q.max_price} onChange={() => set({ min_price: '', max_price: '' })} />Any budget</label>
          {BUDGETS.map(([a, b, l]) => <label className="ck" key={l}><input type="radio" name="budget" checked={(q.min_price || '') === a && (q.max_price || '') === b} onChange={() => set({ min_price: a, max_price: b })} />{l}</label>)}
          <h5>Payment</h5>
          {radio('payment', '', 'Any')}{radio('payment', 'finance', 'Finance available')}{radio('payment', 'cash', 'Only cash')}
          <button className="btn full" style={{ marginTop: 14 }} onClick={() => router.push('/vehicles/')}>Clear filters</button>
        </div>
      </aside>
      <div>
        <div className="toolbar">
          <b>{data ? `${data.total} vehicles in stock` : 'Loading…'}</b>
          <input placeholder="Search model…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && set({ search })} onBlur={() => search !== q.search && set({ search })} />
          <select value={q.sort} onChange={(e) => set({ sort: e.target.value })}>
            <option value="">Sort: Newest first</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="km">KM: lowest first</option><option value="year">Year: newest first</option>
          </select>
        </div>
        {err && <div className="bad">{err}</div>}
        {data && (data.rows.length ? <div className="vgrid">{data.rows.map((v) => <VehicleCard key={v.id} v={v} />)}</div> : <div className="card center">No vehicles match these filters. <a className="link" href="/contact/">Tell us what you need →</a></div>)}
        {pages > 1 && <div className="pager">{Array.from({ length: pages }, (_, i) => i + 1).map((p) => <button key={p} className={'btn' + (p === page ? ' red' : '')} onClick={() => set({ page: String(p) })}>{p}</button>)}</div>}
      </div>
    </div>
  );
}
