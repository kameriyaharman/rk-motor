import { Ic } from '@/components/Icons';
import Link from 'next/link';
import { inr, km, ownerTxt } from '@/lib/api';

export function Photo({ src, alt, className }) {
  return src ? <img src={src} alt={alt} className={className} loading="lazy" /> : <div className={'nophoto ' + (className || '')}><img src="/logo.png" alt="" /></div>;
}

export default function VehicleCard({ v }) {
  return (
    <Link href={`/vehicle/?v=${v.slug}`} className="vcard">
      <div className="vimg">
        <Photo src={v.photos[0]} alt={v.make_model} />
        {v.status === 'Booked' ? <span className="tag dark">Booked</span> : <span className="tag"><Ic n="quality" size={12} /> Quality checked</span>}
        {v.reg_year && <span className="year">{v.reg_year}</span>}
      </div>
      <div className="vbody">
        <h3>{v.make_model}</h3>
        <div className="specs"><span><Ic n="km" size={13} /> {km(v.km_run)}</span><span><Ic n="user" size={13} /> {ownerTxt(v.owner_sl)}</span><span>{v.fuel === 'Electric' ? <><Ic n="ev" size={13} /> EV</> : <><Ic n="fuel" size={13} /> Petrol</>}</span></div>
        <div className="fin">{v.finance_available ? `Finance available · Down ${inr(v.finance_down)}` : 'Only cash'}</div>
        <div className="vfoot"><b>{inr(v.price)}</b><span className="link">View details →</span></div>
      </div>
    </Link>
  );
}
