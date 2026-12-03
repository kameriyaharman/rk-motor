import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Err } from '../components/ui';
import { inr, dmy, inWords, num } from '../format';

// Retail Invoice + Delivery Note — same fields as BK Motors' paper books.
export default function PrintSale() {
  const { id } = useParams();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [which, setWhich] = useState('both');
  useEffect(() => { api(`sales/${id}/print`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <Err msg={err} />;
  if (!d) return <div className="muted">Loading…</div>;
  const s = d.sale, b = d.business;
  const h = s.handover || {};
  const tick = (v) => (v ? '☑' : '☐');
  const paidNow = Number(s.recv_cash) + Number(s.recv_upi) + Number(s.recv_account);
  const Head = ({ title }) => (
    <>
      <div className="ph-head">
        <div className="biz"><b>B.K. Motors</b><div style={{ fontSize: 13, marginTop: 4 }}>{b.address}<br />M. {b.phone}</div></div>
        <div className="r" style={{ fontSize: 14 }}><b style={{ fontSize: 18 }}>{title}</b><br />Invoice No: <b>{s.invoice_no}</b><br />Date: <b>{dmy(s.sale_date)}</b></div>
      </div>
      <div style={{ textAlign: 'center', fontSize: 12, fontFamily: 'Arial', fontWeight: 700, marginBottom: 6 }}>Pre-owned Bike, Scooty &amp; Car Sell / Purchase / Exchange</div>
    </>
  );
  return (
    <>
      <div className="print-actions no-print">
        <button className="btn" onClick={() => nav(-1)}>← Back</button>
        <select className="input" value={which} onChange={(e) => setWhich(e.target.value)}>
          <option value="both">Invoice + Delivery note</option><option value="invoice">Retail invoice only</option><option value="delivery">Delivery note only</option>
        </select>
        <button className="btn primary" onClick={() => window.print()}>🖨 Print / Save PDF</button>
      </div>

      {which !== 'delivery' && (
        <div className="print-page">
          <Head title="RETAIL INVOICE" />
          <div className="bar">Customer details</div>
          <table><tbody>
            <tr><td style={{ width: '25%' }}>Name</td><td>{s.customer_name}</td></tr>
            <tr><td>Address</td><td>{s.address || ''}</td></tr>
            <tr><td>Phone No.</td><td>{s.phone}</td></tr>
          </tbody></table>
          <div style={{ display: 'flex', gap: 14 }}>
            <div style={{ flex: 1 }}>
              <div className="bar">{tick(s.vehicle_type === 'Bike')} Bike &nbsp; {tick(s.vehicle_type === 'Scooty')} Scooty &nbsp; {tick(s.vehicle_type === 'Car')} Car — Purchase details</div>
              <table><tbody>
                <tr><td>Model</td><td>{s.make_model}</td></tr>
                <tr><td>Reg. No.</td><td>{s.reg_number}</td></tr>
                <tr><td>Colour</td><td>{s.colour}</td></tr>
                <tr><td>Engine No.</td><td>{s.engine_no || ''}</td></tr>
                <tr><td>Chassis No.</td><td>{s.chassis_no || ''}</td></tr>
                <tr><td>ODO Meter</td><td>{s.odo_at_sale ? num(s.odo_at_sale) + ' km' : s.km_run ? num(s.km_run) + ' km' : ''}</td></tr>
              </tbody></table>
            </div>
            <div style={{ width: 290 }}>
              <div className="bar">Amount details</div>
              <table><tbody>
                <tr><td>Vehicle price</td><td className="r">{inr(s.vehicle_price)}</td></tr>
                <tr><td>Name transfer</td><td className="r">{inr(s.nt_amount)}</td></tr>
                <tr><td>Insurance</td><td className="r">{inr(s.insurance_amount)}</td></tr>
                <tr><td>Others</td><td className="r">{inr(s.others)}</td></tr>
                <tr><td>Discount / round off</td><td className="r">{Number(s.discount) ? '− ' + inr(s.discount) : inr(0)}</td></tr>
                <tr><td><b>Total</b></td><td className="r"><b>{inr(s.total_receivable)}</b></td></tr>
              </tbody></table>
            </div>
          </div>
          <div className="bar">Payment details</div>
          <table><tbody>
            <tr><td style={{ width: '30%' }}>Purchase mode</td><td>{s.is_finance ? `Finance — ${s.finance_partner}` : 'Cash'}{s.loan_agreement_no ? ` · Loan agreement no. ${s.loan_agreement_no}` : ''}</td></tr>
            {s.is_finance && <tr><td>Down payment</td><td>{inr(s.down_payment)} &nbsp; · &nbsp; EMI {inr(s.emi)} × {s.tenure || '—'} months &nbsp; · &nbsp; Financed {inr(s.financed_amount)}</td></tr>}
            <tr><td>Paid</td><td>Cash {inr(s.recv_cash)} · UPI {inr(s.recv_upi)} · A/C {inr(s.recv_account)}{Number(s.collected_later) ? ` · Later ${inr(s.collected_later)}` : ''} = <b>{inr(paidNow + Number(s.collected_later))}</b></td></tr>
            <tr><td>Due (if any)</td><td>{inr(Math.max(0, s.payment_due))}{s.payment_due > 0 && s.next_payment_date ? ` · Due payment date ${dmy(s.next_payment_date)}` : ''}</td></tr>
            <tr><td>Amount in words</td><td>{inWords(s.total_receivable)}</td></tr>
          </tbody></table>
          <div className="sig"><div>Customer's Signature</div><div>For BK Motors</div></div>
        </div>
      )}

      {which !== 'invoice' && (
        <div className={'print-page' + (which === 'both' ? ' page-break' : '')}>
          <Head title="DELIVERY NOTE" />
          <div className="bar">Customer details</div>
          <table><tbody>
            <tr><td style={{ width: '30%' }}>Customer's name</td><td>{s.customer_name}</td></tr>
            <tr><td>Address</td><td>{s.address || ''}</td></tr>
            <tr><td>Phone number</td><td>{s.phone}</td></tr>
          </tbody></table>
          <div className="bar">Purchase information</div>
          <table><tbody>
            <tr><td style={{ width: '30%' }}>Purchase mode</td><td>{s.is_finance ? `Finance — ${s.finance_partner}` : 'Cash'}</td></tr>
            <tr><td>Loan agreement no.</td><td>{s.loan_agreement_no || ''}</td></tr>
          </tbody></table>
          <div className="bar">Vehicle details</div>
          <table><tbody>
            <tr><td style={{ width: '30%' }}>Vehicle type</td><td>{tick(s.vehicle_type === 'Bike')} Bike &nbsp; {tick(s.vehicle_type === 'Scooty')} Scooty &nbsp; {tick(s.vehicle_type === 'Car')} Car</td></tr>
            <tr><td>Registration no.</td><td>{s.reg_number}</td></tr>
            <tr><td>Make &amp; model</td><td>{s.make_model}</td></tr>
            <tr><td>Colour</td><td>{s.colour}</td></tr>
            <tr><td>Registration date</td><td>{s.reg_date ? dmy(s.reg_date) : s.reg_year || ''}</td></tr>
            <tr><td>Engine number</td><td>{s.engine_no || ''}</td></tr>
            <tr><td>Chassis number</td><td>{s.chassis_no || ''}</td></tr>
            <tr><td>Odometer reading (ODO)</td><td>{s.odo_at_sale ? num(s.odo_at_sale) + ' km' : ''}</td></tr>
          </tbody></table>
          <div className="bar">Declaration by buyer</div>
          <p className="decl">I hereby confirm that I have taken delivery of the above-mentioned vehicle from BK Motors in good condition along with the related documents.</p>
          <p className="decl">I declare that the vehicle has been inspected and accepted by me to my full satisfaction. I understand that from the date and time of delivery, I shall be solely responsible for any accident, traffic violations, legal issues, taxes, insurance, transfer of ownership, and any liabilities related to the vehicle.</p>
          <div className="bar">Documents handed over</div>
          <table><tbody><tr>
            <td>RC: {tick(h.rc === 'OG')} OG {tick(h.rc === 'Copy')} Copy</td>
            <td>{tick(h.insurance)} Insurance</td><td>{tick(h.tax)} Tax receipt</td><td>{tick(h.puc)} PUC certificate</td><td>{tick(h.key)} Key</td><td>{tick(h.invoice)} Invoice</td>
          </tr></tbody></table>
          <div className="sig"><div>Buyer's Signature</div><div>Seller's Signature (For BK Motors)</div></div>
        </div>
      )}
    </>
  );
}
