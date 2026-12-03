import { PageHead } from '@/components/Content';
import { Ic } from '@/components/Icons';
import Emi from '@/components/Emi';
import EnquiryForm from '@/components/EnquiryForm';
import Partners from '@/components/Partners';

export const metadata = { title: 'Two-wheeler Finance & EMI Calculator', description: 'Ride now, pay in easy EMIs. Two-wheeler finance with IDFC First, Shriram Finance and Bike Bazar at BK Motors. Low down payment, paperwork done in the showroom.' };

export default function Page() {
  return (
    <>
      <PageHead page="finance" />
      <section><div className="wrap two">
        <div className="card" id="apply"><h4>Apply for finance</h4>
          <EnquiryForm kind="finance" button="Check eligibility" fields={[
            { name: 'name', label: 'Name', required: true }, { name: 'phone', label: 'Phone (10 digits)', type: 'phone', required: true },
            { name: 'preferred_model', label: 'Vehicle of interest', placeholder: 'Honda Activa 6G' }, { name: 'down_payment', label: 'Down payment I can pay (₹)', type: 'number' },
            { name: 'occupation', label: 'Occupation', type: 'select', options: ['Salaried', 'Self-employed', 'Business', 'Farmer', 'Student', 'Other'] },
            { name: 'monthly_income', label: 'Monthly income (₹)', type: 'number' }, { name: 'address', label: 'Area', wide: true },
          ]} />
        </div>
        <Emi />
      </div></section>
      <section className="alt"><div className="wrap">
        <Partners kind="finance" title="Our finance partners" />
        <div className="grid3" style={{ marginTop: 30 }}>
          <div className="card"><h4><Ic n="doc" /> Documents needed</h4><ul className="list"><li>Aadhaar &amp; PAN</li><li>Address proof</li><li>Bank statement (3 months)</li><li>2 photos</li></ul></div>
          <div className="card"><h4><Ic n="ev" /> How it works</h4><p className="muted">Choose vehicle → submit documents → approval in 1–2 days → pay down payment → ride home.</p></div>
          <div className="card"><h4><Ic n="info" /> Good to know</h4><p className="muted">Loan approval, interest rate and tenure are decided by the lender based on your eligibility.</p></div>
        </div>
      </div></section>
    </>
  );
}
