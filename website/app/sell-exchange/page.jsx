import { Ic } from '@/components/Icons';
import { IMG } from '@/lib/images';
import EnquiryForm from '@/components/EnquiryForm';

export const metadata = { title: 'Sell or Exchange Your Bike — Best Price, Same-day Payment', description: 'Sell or exchange your two-wheeler at BK Motors. Fair price, same-day payment, extra exchange bonus. We handle NOC and RC transfer.' };

const STEPS = [['Share details', 'Reg no., model, year, KM & photos'], ['Get a price', 'We call back with a fair offer'], ['Inspection', 'Quick check at showroom or home'], ['Get paid', 'Same-day payment, we handle NOC & transfer']];

export default function Page() {
  return (
    <>
      <div className="pagehead" style={{ '--ph-img': `url(${IMG.scooterRed})` }}><div className="wrap"><div className="eyebrow">Sell · Exchange</div><h1>Sell your bike in a day.<br />Get paid the same day.</h1></div></div>
      <section><div className="wrap">
        <div className="steps">{STEPS.map(([t, d], i) => <div className="step" key={t}><b className="n">{i + 1}</b><h4 style={{ margin: '0 0 4px' }}>{t}</h4><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}</div>
        <div className="two">
          <div className="card"><h4>Tell us about your vehicle</h4>
            <EnquiryForm kind="sell" kinds={[['sell', 'Sell'], ['exchange', 'Exchange']]} button="Get my price" photos="Upload up to 6 photos — front, back, sides & odometer"
              fields={[
                { name: 'reg_no', label: 'Registration number', placeholder: 'WB 26 AN 5510', required: true }, { name: 'model', label: 'Make & model', placeholder: 'Honda Unicorn 160', required: true },
                { name: 'year', label: 'Year', type: 'number' }, { name: 'km', label: 'KM driven', type: 'number' },
                { name: 'owner', label: 'Owner', type: 'select', options: ['1st owner', '2nd owner', '3rd owner or more'] }, { name: 'loan_running', label: 'Loan running?', type: 'select', options: ['No', 'Yes'] },
                { name: 'expected_price', label: 'Expected price (₹)', type: 'number' }, { name: 'name', label: 'Your name', required: true },
                { name: 'phone', label: 'Phone (10 digits)', type: 'phone', required: true }, { name: 'address', label: 'Area' },
              ]} />
          </div>
          <div>
            <div className="card" style={{ marginBottom: 16 }}><h4><Ic n="gift" /> Exchange bonus</h4><p className="muted" style={{ margin: 0 }}>Exchange your current two-wheeler against any vehicle in our showroom and get an extra bonus on your old vehicle's price.</p></div>
            <div className="card"><h4>Documents to bring</h4><ul className="list"><li>RC book / smart card</li><li>Insurance copy</li><li>Owner ID (Aadhaar / PAN)</li><li>NOC if a loan was taken</li><li>Both keys</li></ul></div>
          </div>
        </div>
      </div></section>
    </>
  );
}
