import { PageHead, ServicesList } from '@/components/Content';
import { Ic } from '@/components/Icons';
import Link from 'next/link';
import RcTrack from '@/components/RcTrack';
import EnquiryForm from '@/components/EnquiryForm';
import Partners from '@/components/Partners';

export const metadata = { title: 'Our Services — RC Transfer, Insurance, Finance, RTO Support', description: 'Sell, purchase, exchange, finance, insurance, 7-day guaranteed RC transfer, challan payment, driving licence, CF and tax update at BK Motors.' };


export default function Page() {
  return (
    <>
      <PageHead page="services" />
      <section><div className="wrap">
        <ServicesList />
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
