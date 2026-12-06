import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Err } from '../components/ui';
import { inr, dmy, inWords, num } from '../format';
import { TERMS, TERMS_DECLARATION } from '../terms';

// Retail Invoice + Delivery Note — same fields as BK Motors' paper books.
export default function PrintSale() {
  const { id } = useParams();
  const nav = useNavigate();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [which, setWhich] = useState('all');
  useEffect(() => { api(`sales/${id}/print`).then(setD).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <Err msg={err} />;
  if (!d) return <div className="muted">Loading…</div>;
  const s = d.sale, b = d.business;
  const h = s.handover || {};
  const tick = (v) => (v ? '☑' : '☐');
  const paidNow = Number(s.recv_cash) + Number(s.recv_upi) + Number(s.recv_account);
  const box = (v) => <span className="cb">{v ? '✓' : ''}</span>;
  const L = ({ label, children, w }) => <div className="ln" style={w ? { flex: w } : undefined}><span className="lb">{label}</span><span className="dv">{children}</span></div>;
  const phone = b.phone || '';
  const totalPaid = paidNow + Number(s.collected_later || 0);
  const odo = s.odo_at_sale ? `${num(s.odo_at_sale)} km` : s.km_run ? `${num(s.km_run)} km` : '';
  return (
    <>
      <div className="print-actions no-print">
        <button className="btn" onClick={() => nav(-1)}>← Back</button>
        <select className="input" value={which} onChange={(e) => setWhich(e.target.value)}>
          <option value="all">Invoice + Delivery note + Terms</option><option value="both">Invoice + Delivery note</option><option value="invoice">Retail invoice only</option>
          <option value="delivery">Delivery note only</option><option value="terms">Terms &amp; conditions only</option>
        </select>
        <button className="btn primary" onClick={() => window.print()}>🖨 Print / Save PDF</button>
      </div>

      {['all', 'both', 'invoice'].includes(which) && (
        <div className="print-page inv">
          <div className="inv-frame">
            <div className="inv-top">
              <div className="inv-no">Invoice No. <b>{s.invoice_no}</b></div>
              <div className="inv-om">Om Sri Ganeshay Namah</div>
            </div>
            <div className="inv-head">
              <div className="inv-name">
                <div className="inv-title">B.K. Motors</div>
                <div className="inv-addr">{b.address}</div>
                <div className="inv-ph">M.- {phone}</div>
              </div>
              <img src="./logo.png" alt="" className="inv-logo" />
            </div>
            <div className="inv-bar big">Pre-owned Bike, Scooty &amp; Car Sell/Purchase/Exchange</div>
            <div className="inv-sub"><span>Retail Invoice</span></div>
            <div className="inv-row"><span /><L label="Date:" w="0 0 220px">{dmy(s.sale_date)}</L></div>
            <L label="Name">{s.customer_name}</L>
            <L label="Address">{s.address || ''}</L>
            <L label="Phone No.">{s.phone}</L>
            <div className="inv-bar types">
              <span>{box(s.vehicle_type === 'Bike')} Bike</span><span>{box(s.vehicle_type === 'Scooty')} Scooty</span><span>{box(s.vehicle_type === 'Car')} Car</span>
              <span className="pd">Purchase Details</span>
            </div>
            <div className="inv-cols">
              <div className="inv-left">
                <L label="Model">{s.make_model}</L>
                <L label="Reg. No.">{s.reg_number}</L>
                <L label="Colour">{s.colour}</L>
                <L label="Engine No.">{s.engine_no || ''}</L>
                <L label="Chassis No.">{s.chassis_no || ''}</L>
                <L label="ODO Meter">{odo}</L>
              </div>
              <div className="inv-amt">
                <div className="amt-h">Amount Details</div>
                <L label="Vehicle Price">{inr(s.vehicle_price)}</L>
                <L label="Name Transfer">{Number(s.nt_amount) ? inr(s.nt_amount) : '—'}</L>
                <L label="Insurance">{Number(s.insurance_amount) ? inr(s.insurance_amount) : '—'}</L>
                <L label="Others">{Number(s.others) ? inr(s.others) : '—'}</L>
                <L label="Discount/Round off">{Number(s.discount) ? '− ' + inr(s.discount) : '—'}</L>
                <div className="amt-total"><span>Total</span><b>{inr(s.total_receivable)}</b></div>
              </div>
            </div>
            <div className="inv-bar center">Payment Details</div>
            <L label="Purchase Mode (Cash / Finance):">{s.is_finance ? `Finance — ${s.finance_partner}${s.loan_agreement_no ? ` (Loan agreement ${s.loan_agreement_no})` : ''}` : 'Cash'}</L>
            <div className="inv-row">
              <L label="Down Payment" w="1">{s.is_finance ? inr(s.down_payment) : '—'}</L>
              <L label="EMI" w="1">{s.is_finance && s.emi ? `${inr(s.emi)} × ${s.tenure || '—'} Month` : '—'}</L>
            </div>
            <L label="Paid (Cash / UPI):">{`Cash ${inr(s.recv_cash)}  ·  UPI ${inr(s.recv_upi)}${Number(s.recv_account) ? `  ·  A/C ${inr(s.recv_account)}` : ''}${Number(s.collected_later) ? `  ·  Later ${inr(s.collected_later)}` : ''}  =  ${inr(totalPaid)}`}</L>
            <div className="inv-row">
              <L label="Due (if any)" w="1">{s.payment_due > 0 ? inr(s.payment_due) : 'Nil'}</L>
              <L label="Due Payment Date" w="1">{s.payment_due > 0 ? dmy(s.next_payment_date) : '—'}</L>
            </div>
            <L label="Amount in Word:">{inWords(s.total_receivable)}</L>
            <div className="sig inv-sig"><div>Customer&apos;s Signature</div><div>For BK Motors</div></div>
          </div>
        </div>
      )}

      {['all', 'both', 'delivery'].includes(which) && (
        <div className={'print-page dn' + (which !== 'delivery' ? ' page-break' : '')}>
          <div className="dn-title">DELIVERY NOTE</div>
          <div className="dn-head">
            <div>
              <div className="dn-name">BK MOTORS</div>
              <div className="dn-addr">{b.address}</div>
            </div>
            <div className="dn-meta">
              <L label="Date:">{dmy(s.sale_date)}</L>
              <L label="Invoice No:">{s.invoice_no}</L>
            </div>
          </div>
          <div className="dn-sec">👤 Customer Details</div>
          <L label="Customer's Name :">{s.customer_name}</L>
          <L label="Address :">{s.address || ''}</L>
          <L label="Phone Number :">{s.phone}</L>
          <div className="dn-sec">💰 Purchase Information</div>
          <L label="Purchase Mode :">{s.is_finance ? `Finance — ${s.finance_partner}` : 'Cash'}</L>
          <L label="Loan Agreement No :">{s.loan_agreement_no || ''}</L>
          <div className="dn-sec">🏍 Vehicle Details</div>
          <div className="ln"><span className="lb">Vehicle Type :</span><span className="dv plain">Bike ({s.vehicle_type === 'Bike' ? '✓' : ' '}) / Scooty ({s.vehicle_type === 'Scooty' ? '✓' : ' '}) / Car ({s.vehicle_type === 'Car' ? '✓' : ' '})</span></div>
          <L label="Registration No :">{s.reg_number}</L>
          <L label="Make & Model :">{s.make_model}</L>
          <L label="Color :">{s.colour}</L>
          <L label="Registration Date :">{s.reg_date ? dmy(s.reg_date) : s.reg_year || ''}</L>
          <L label="Engine Number :">{s.engine_no || ''}</L>
          <L label="Chassis Number :">{s.chassis_no || ''}</L>
          <L label="Odometer Reading (ODO) :">{odo}</L>
          <div className="dn-sec">📄 Declaration by Buyer</div>
          <p className="decl indent">I hereby confirm that I have taken delivery of the above-mentioned vehicle from BK Motors in good condition along with the related documents.</p>
          <p className="decl indent">I declare that the vehicle has been inspected and accepted by me to my full satisfaction. I understand that from the date and time of delivery, I shall be solely responsible for any accident, traffic violations, legal issues, taxes, insurance, transfer of ownership, and any liabilities related to the vehicle.</p>
          <div className="dn-sec">📁 Documents Handed Over</div>
          <div className="dn-docs">
            <span>* RC : OG ({h.rc === 'OG' ? '✓' : ' '}) / Copy ({h.rc === 'Copy' ? '✓' : ' '})</span>
            <span>* Tax Receipt ({h.tax ? '✓' : ' '})</span>
            <span>* Key : ({h.key ? '✓' : ' '})</span>
            <span>* Insurance policy bond ({h.insurance ? '✓' : ' '})</span>
            <span>* PUC Certificate ({h.puc ? '✓' : ' '})</span>
            <span>* Invoice ({h.invoice ? '✓' : ' '})</span>
          </div>
          <div className="sig dn-sig"><div>Buyer&apos;s Signature</div><div>Seller&apos;s Signature (For BK Motors)</div></div>
        </div>
      )}

      {['all', 'terms'].includes(which) && (
        <div className={'print-page terms' + (which === 'all' ? ' page-break' : '')}>
          <div style={{ textAlign: 'center', borderBottom: '2px solid #111', paddingBottom: 8, marginBottom: 10 }}>
            <img src="./logo.png" alt="" style={{ width: 64, height: 64, borderRadius: 8, margin: '0 auto 4px' }} />
            <b style={{ fontSize: 24, fontFamily: 'Georgia, serif' }}>BK MOTORS</b>
            <div style={{ fontSize: 12 }}>Pre-Owned 2 &amp; 4 Wheeler Showroom · Drive Your Dream</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 6 }}>NOTICE / DECLARATION — TERMS &amp; CONDITIONS REGARDING PURCHASE, SALE &amp; EXCHANGE</div>
            <div style={{ fontSize: 12 }}>Invoice No: <b>{s.invoice_no}</b> · Date: <b>{dmy(s.sale_date)}</b> · Vehicle: <b>{s.make_model} ({s.reg_number})</b> · Customer: <b>{s.customer_name}</b></div>
          </div>
          {TERMS.map((t, i) => (
            <div key={t.t} className="decl" style={{ marginBottom: 6 }}>
              <b>{i + 1}. {t.t.toUpperCase()}</b>
              {t.p.map((x) => <div key={x}>{x}</div>)}
              {t.list && <div>{t.list.join(' · ')}</div>}
              {t.table && <table style={{ width: 'auto', margin: '4px 0' }}><tbody><tr><th colSpan={2}>{t.table.title}</th></tr>{t.table.rows.map(([a, b]) => <tr key={a}><td>{a}</td><td className="r">{b}</td></tr>)}</tbody></table>}
              {t.after && t.after.map((x) => <div key={x}>{x}</div>)}
            </div>
          ))}
          <div className="decl"><b>SPECIAL DECLARATION</b>{TERMS_DECLARATION.map((x) => <div key={x}>{x}</div>)}</div>
          <div className="decl" style={{ textAlign: 'center', marginTop: 6 }}><b>THANK YOU — BK MOTORS · Your Trust, Our Responsibility.</b></div>
          <div className="sig" style={{ marginTop: 40 }}><div>Customer's Signature (read &amp; accepted)</div><div>For BK Motors</div></div>
        </div>
      )}
    </>
  );
}
