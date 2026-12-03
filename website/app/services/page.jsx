import { Ic } from '@/components/Icons';
import { IMG } from '@/lib/images';
import Link from 'next/link';
import RcTrack from '@/components/RcTrack';
import EnquiryForm from '@/components/EnquiryForm';
import Partners from '@/components/Partners';

export const metadata = { title: 'Our Services — RC Transfer, Insurance, Finance, RTO Support', description: 'Sell, purchase, exchange, finance, insurance, 7-day guaranteed RC transfer, challan payment, driving licence, CF and tax update at BK Motors.' };

const S = [
  ['exchange', 'Sell – Purchase – Exchange', 'Fair price for your old vehicle with same-day payment, and an extra bonus on exchange.', '/sell-exchange/', 'Get price'],
  ['finance', 'Finance facility available', 'Two-wheeler loans with IDFC First, Shriram Finance and Bike Bazar. Low down payment.', '/finance/', 'Check EMI'],
  ['quality', 'Best quality assurance', 'Every vehicle is inspected — engine, brakes, tyres, electricals, chassis and documents.', '/vehicles/', 'See vehicles'],
  ['shield', 'Insurance at best price', 'New policy, renewal and HPA endorsement for any two-wheeler — bought here or outside.'],
  ['doc', 'Hassle-free RC transfer', 'TO, HPA / HPT handled with the RTO. 7 days guaranteed. Track the status online below.'],
  ['rto', 'RTO support', 'All paperwork with the RTO handled for you — no running around.'],
  ['challan', 'Challan payment', 'Pending traffic challans checked and cleared for your vehicle.'],
  ['licence', 'Driving licence', 'Help with learner and permanent driving licence applications.'],
  ['refresh', 'CF update', 'Certificate of fitness renewal and update.'],
  ['tax', 'Tax update', 'Road tax / token renewal and update.'],
];

export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.workshopBike})` }}><div className="wrap"><div className="eyebrow">Our services</div><h1>Before and after the sale — we've got you</h1></div></div>
      <section><div className="wrap">
        <div className="grid3">{S.map(([i, t, d, href, cta]) => (
          <div className="card svc reveal" key={t}><div className="ic badge"><Ic n={i} size={24} /></div><h3>{t}</h3><p>{d}</p>
            {href ? <Link href={href} className="link">{cta} →</Link> : <a href="#enquire" className="link">Enquire →</a>}</div>
        ))}</div>
        <Partners kind="insurance" title="Our insurance partners" />
      </div></section>
      <section className="alt"><div className="wrap two">
        <div className="card" id="enquire"><h4>Service enquiry</h4>
          <EnquiryForm kind="service" fields={[
            { name: 'service', label: 'Service', type: 'select', options: ['RC name transfer', 'Insurance', 'Challan payment', 'Driving licence', 'CF update', 'Tax update', 'NOC / loan closure', 'Servicing & repair', 'Other'], required: true },
            { name: 'reg_no', label: 'Vehicle reg. no.' }, { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone (10 digits)', type: 'phone', required: true },
            { name: 'message', label: 'Message', type: 'textarea', wide: true },
          ]} />
        </div>
        <RcTrack />
      </div></section>
    </>
  );
}
