'use client';
import { Ic } from '@/components/Icons';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { get, inr, km, ownerTxt } from '@/lib/api';
import { useSite, waLink, telLink } from '@/lib/site';
import VehicleCard, { Photo } from './VehicleCard';
import EnquiryForm from './EnquiryForm';
import Emi from './Emi';

const monthYear = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—');

export default function VehicleDetail() {
  const slug = useSearchParams().get('v') || '';
  const site = useSite();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [img, setImg] = useState(0);
  useEffect(() => { if (slug) get('public/vehicles/' + encodeURIComponent(slug)).then((x) => { setD(x); setImg(0); document.title = `${x.vehicle.make_model} · ${inr(x.vehicle.price)} · BK Motors`; }).catch((e) => setErr(e.message)); }, [slug]);
  if (err) return <div className="wrap" style={{ padding: '50px 20px' }}><div className="card center"><h2>{err}</h2><Link href="/vehicles/" className="btn red">See vehicles in stock</Link></div></div>;
  if (!d) return <div className="wrap muted" style={{ padding: 40 }}>Loading…</div>;
  const v = d.vehicle;
  const msg = `Hi BK Motors, I'm interested in ${v.make_model} (${v.stock_code}) listed at ${inr(v.price)}.`;
  return (
    <>
      <div className="wrap" style={{ paddingTop: 20 }}><div className="crumbs"><Link href="/vehicles/">Vehicles</Link> / {v.brand || v.vehicle_type} / {v.make_model}</div></div>
      <div className="wrap detail">
        <div>
          <div className="gallery-main"><Photo src={v.photos[img]} alt={v.make_model} />
            <span className="tag"><Ic n="quality" size={12} /> Quality checked</span>{v.photos.length > 0 && <span className="year"><Ic n="camera" size={12} /> {img + 1} / {v.photos.length}</span>}</div>
          {v.photos.length > 1 && <div className="thumbs">{v.photos.map((p, i) => <img key={p} src={p} alt="" className={i === img ? 'on' : ''} onClick={() => setImg(i)} />)}</div>}
          <div className="card" style={{ marginTop: 18 }}>
            <h4>What we checked</h4>
            <div className="checks">{['Engine & clutch', 'Brakes & tyres', 'Electricals & lights', 'Chassis & frame no.'].map((x) => <span key={x}><Ic n="quality" className="ok-ic" /> {x}</span>)}
              <span><Ic n={v.documents.rc ? 'quality' : 'pending'} className="ok-ic" /> RC</span><span><Ic n={v.documents.insurance ? 'quality' : 'pending'} className="ok-ic" /> Insurance</span></div>
            {v.description && <p className="muted" style={{ marginBottom: 0 }}>{v.description}</p>}
          </div>
        </div>
        <div>
          <h1 style={{ fontSize: 32 }}>{v.make_model}</h1>
          <div>{v.status === 'Booked' ? <span className="pill amber">Booked</span> : <span className="pill">Ready to sell</span>}{v.finance_available && <span className="pill">Finance available</span>}</div>
          <div className="price" style={{ marginTop: 12 }}>{inr(v.price)}</div>
          {v.finance_available && <div className="muted">Down payment from {inr(v.finance_down)}</div>}
          <div className="kvs">
            <div><small>Year</small><b>{v.reg_year || '—'}</b></div><div><small>KM driven</small><b>{km(v.km_run)}</b></div>
            <div><small>Owner</small><b>{ownerTxt(v.owner_sl)}</b></div><div><small>Fuel</small><b>{v.fuel}</b></div>
            <div><small>Colour</small><b>{v.colour || '—'}</b></div><div><small>Reg.</small><b>{v.reg_masked || '—'}</b></div>
            <div><small>Insurance till</small><b>{monthYear(v.insurance_till)}</b></div><div><small>Stock ID</small><b>{v.stock_code}</b></div>
          </div>
          <div className="actions">
            <a href="#enquire" className="btn red">Book a test ride</a>
            <a href={waLink(site, msg)} className="btn" target="_blank" rel="noreferrer"><Ic n="whatsapp" className="wa" /> WhatsApp</a>
            <a href={telLink(site)} className="btn"><Ic n="phone" /> Call</a>
          </div>
          {v.finance_available && <Emi price={v.price} down={v.finance_down} compact />}
          <div className="card" id="enquire" style={{ marginTop: 16 }}>
            <h4>Enquire about this {v.vehicle_type === 'Scooty' ? 'scooty' : 'bike'}</h4>
            <EnquiryForm kind="test_ride" extra={{ vehicle_id: v.id }} button="Send enquiry"
              fields={[{ name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone (10 digits)', type: 'phone', required: true },
                { name: 'purchase_mode', label: 'Purchase mode', type: 'select', options: ['Cash', 'Finance', 'Not sure'] }, { name: 'test_ride_date', label: 'Preferred test ride date', type: 'date' }]} />
            <p className="tiny">We'll call you back to confirm.</p>
          </div>
        </div>
      </div>
      {d.similar.length > 0 && <section style={{ paddingTop: 0 }}><div className="wrap"><h2>Similar vehicles</h2><div className="vgrid">{d.similar.map((x) => <VehicleCard key={x.id} v={x} />)}</div></div></section>}
    </>
  );
}
