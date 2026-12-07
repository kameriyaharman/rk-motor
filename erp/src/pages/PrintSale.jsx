import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { Err } from '../components/ui';
import { inr, dmy, inWords, num } from '../format';
import { BN_INTRO, BN_TERMS } from '../termsBn';
import '@fontsource/roboto-condensed/400.css';
import '@fontsource/roboto-condensed/600.css';
import '@fontsource/roboto-condensed/700.css';
import '@fontsource/roboto-condensed/800.css';
import '@fontsource/roboto-condensed/600-italic.css';
import '@fontsource/roboto-condensed/700-italic.css';
import '@fontsource/roboto-condensed/800-italic.css';
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/600.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/noto-sans-bengali/800.css';
import '../print3.css';

/* Small line icons for the printed pages (navy, print crisp at any size). */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const ICONS = {
  pin: <svg viewBox="0 0 24 24"><path fill="#d7151f" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" /></svg>,
  phone: <svg viewBox="0 0 24 24"><path fill="#d7151f" d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" /></svg>,
  user: <svg viewBox="0 0 24 24"><circle cx="12" cy="7.5" r="4.2" fill="currentColor" /><path fill="currentColor" d="M3.5 21c.6-4.6 4.1-7.2 8.5-7.2s7.9 2.6 8.5 7.2z" /></svg>,
  money: <svg viewBox="0 0 24 24"><path fill="#e7a417" d="M9 3h6l-1.6 3h-2.8zM7.5 8.5C4.6 11 3.5 14 3.5 16.5 3.5 19.6 6.6 21 12 21s8.5-1.4 8.5-4.5c0-2.5-1.1-5.5-4-8z" /><text x="12" y="18" fontSize="8" textAnchor="middle" fill="#123" fontWeight="700">$</text></svg>,
  bike: <svg viewBox="0 0 24 24" {...P}><circle cx="5.5" cy="16" r="3.5" /><circle cx="18.5" cy="16" r="3.5" /><path d="M5.5 16l4-6h5l4 6M9.5 10l-1-2.5H6M14.5 10l1.5-3h2.5" /></svg>,
  doc: <svg viewBox="0 0 24 24" {...P}><path d="M6 2.5h8l4 4v15H6z" /><path d="M14 2.5v4h4M9 11h6M9 14.5h6M9 18h4" /></svg>,
  folder: <svg viewBox="0 0 24 24"><path fill="#f2b632" d="M2.5 6.5a2 2 0 0 1 2-2h5l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" /><path fill="#f7cd5d" d="M2.5 10h19v8a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z" /></svg>,
  warn: <svg viewBox="0 0 24 24"><path fill="#d7151f" d="M12 2.5 1.5 21h21z" /><path fill="#fff" d="M11 9h2v6.5h-2zM11 17h2v2h-2z" /></svg>,
  check: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#183a8c" /><path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  car: <svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 10.5 6.8 5.8A2 2 0 0 1 8.7 4.5h6.6a2 2 0 0 1 1.9 1.3L19 10.5a2.5 2.5 0 0 1 2 2.4V18h-2v1.5a1.5 1.5 0 0 1-3 0V18H8v1.5a1.5 1.5 0 0 1-3 0V18H3v-5.1a2.5 2.5 0 0 1 2-2.4zm2.2 0h9.6l-1.4-3.6H8.6zM6.5 15.5a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8zm11 0a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8z" /></svg>,
  swap: <svg viewBox="0 0 24 24" {...P} strokeWidth="2.4"><path d="M4 8h15l-4-4M20 16H5l4 4" /></svg>,
  cycle: <svg viewBox="0 0 24 24" {...P} strokeWidth="2.4"><path d="M20 11a8 8 0 0 0-14.3-4.6L4 8M4 13a8 8 0 0 0 14.3 4.6L20 16" /><path d="M4 3.5V8h4.5M20 20.5V16h-4.5" /></svg>,
  star: <svg viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.5 2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-5-4.5 6.6-.7z" /></svg>,
  info: <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#122b6b" /><path fill="#fff" d="M11 10h2v7.5h-2zM11 6.5h2v2h-2z" /></svg>,
};
const Ic = ({ n }) => <span className="b3-ic">{ICONS[n]}</span>;

/* Faint motorcycle line drawing used between the invoice signatures. */
const BikeArt = () => (
  <svg viewBox="0 0 220 120" className="b3-bikeart" fill="none" stroke="#9fb0d6" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="45" cy="85" r="30" /><circle cx="45" cy="85" r="12" /><circle cx="175" cy="85" r="30" /><circle cx="175" cy="85" r="12" />
    <path d="M45 85l38-38h40l22 18 30 20M83 47l-8-14h-18M123 47l14-22 20 3M100 60h45l-15 25H70" />
    <path d="M150 28c12-8 30-6 40 4" />
  </svg>
);

const Brand = ({ b }) => (
  <div className="b3-brand">
    <img src="./logo.png" alt="BK Motors" />
    <div className="b3-vr" />
    <div className="b3-bname">
      <b>BK MOTORS</b>
      <i>Ride Safe • Ride Smart • Ride Happy</i>
      <span className="b3-swoosh" />
    </div>
  </div>
);

const Tab = ({ icon, children }) => <div className="b3-tab"><span className="b3-tabpill"><Ic n={icon} />{children}</span></div>;
const F = ({ label, children }) => <div className="b3-f"><span className="b3-fl">{label}</span><span className="b3-fv">{children}</span></div>;
const Box = ({ on }) => <span className={'b3-box' + (on ? ' on' : '')}>{on ? '✓' : ''}</span>;
const tickTxt = (on) => (on ? '✓' : '  ');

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
  const phone = (b.phone || '').replace(/^(\+91)?\s*/, '');
  const phonePretty = phone.length === 10 ? `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` : b.phone;
  const paidNow = Number(s.recv_cash) + Number(s.recv_upi) + Number(s.recv_account);
  const totalPaid = paidNow + Number(s.collected_later || 0);
  const odo = s.odo_at_sale ? `${num(s.odo_at_sale)} km` : s.km_run ? `${num(s.km_run)} km` : '';
  const amt = (v, neg) => (Number(v) ? (neg ? '− ' : '') + inr(v) : '—');
  const show = (k) => which === 'all' || (which === 'both' && k !== 'terms') || which === k;

  return (
    <div className="b3-wrap">
      <div className="print-actions no-print">
        <button className="btn" onClick={() => nav(-1)}>← Back</button>
        <select className="input" value={which} onChange={(e) => setWhich(e.target.value)}>
          <option value="all">Invoice + Delivery note + Terms (চুক্তিপত্র)</option><option value="both">Invoice + Delivery note</option><option value="invoice">Retail invoice only</option>
          <option value="delivery">Delivery note only</option><option value="terms">Terms &amp; conditions (চুক্তিপত্র) only</option>
        </select>
        <button className="btn primary" onClick={() => window.print()}>🖨 Print / Save PDF</button>
      </div>

      {/* ---------------- RETAIL INVOICE ---------------- */}
      {show('invoice') && (
        <section className="b3-page b3-inv">
          <div className="b3-corner" />
          <header className="b3-ihead">
            <img src="./logo.png" alt="BK Motors" className="b3-ilogo" />
            <div className="b3-ititle">
              <div className="b3-om"><span />|| Om Shri Ganeshay Namo ||<span /></div>
              <h1>B.K. MOTORS</h1>
              <div className="b3-tag">PREMIUM USED BIKE &amp; SCOOTY SALE / PURCHASE / EXCHANGE</div>
              <div className="b3-ad"><Ic n="pin" />{b.address}</div>
              <div className="b3-ph"><Ic n="phone" />M. - {phonePretty}</div>
            </div>
          </header>
          <div className="b3-rib"><span>RETAIL INVOICE</span></div>
          <div className="b3-nobar"><div>INVOICE NO. : <b>{s.invoice_no}</b></div><div>DATE : <b>{dmy(s.sale_date)}</b></div></div>

          <div className="b3-card">
            <div className="b3-ch">CUSTOMER DETAILS</div>
            <table className="b3-t"><tbody>
              <tr><th>CUSTOMER NAME</th><td>{s.customer_name}</td><th className="nar">PHONE NO.</th><td className="nar2">{s.phone}</td></tr>
              <tr><th>ADDRESS</th><td colSpan={3}>{s.address || ''}</td></tr>
            </tbody></table>
          </div>

          <div className="b3-two">
            <div className="b3-card">
              <div className="b3-ch">VEHICLE &amp; PURCHASE DETAILS</div>
              <table className="b3-t"><tbody>
                <tr><th>VEHICLE TYPE :</th><td className="types"><Box on={s.vehicle_type === 'Bike'} />BIKE <Box on={s.vehicle_type === 'Scooty'} />SCOOTY <Box on={s.vehicle_type === 'Car'} />CAR</td></tr>
                <tr><th>MODEL</th><td>{s.make_model}</td></tr>
                <tr><th>REG. NO.</th><td>{s.reg_number}</td></tr>
                <tr><th>COLOUR</th><td>{s.colour}</td></tr>
                <tr><th>ENGINE NO.</th><td>{s.engine_no || ''}</td></tr>
                <tr><th>CHASSIS NO.</th><td>{s.chassis_no || ''}</td></tr>
                <tr><th>ODO METER</th><td>{odo}</td></tr>
              </tbody></table>
            </div>
            <div className="b3-card">
              <div className="b3-ch">AMOUNT DETAILS</div>
              <table className="b3-t amt"><tbody>
                <tr><th>Vehicle Price</th><td>{inr(s.vehicle_price)}</td></tr>
                <tr><th>Name Transfer</th><td>{amt(s.nt_amount)}</td></tr>
                <tr><th>Insurance</th><td>{amt(s.insurance_amount)}</td></tr>
                <tr><th>Others</th><td>{amt(s.others)}</td></tr>
                <tr><th>Discount / Round off</th><td>{amt(s.discount, true)}</td></tr>
                <tr className="tot"><th>TOTAL</th><td><span className="b3-totbox">{inr(s.total_receivable)}</span></td></tr>
              </tbody></table>
            </div>
          </div>

          <div className="b3-card">
            <div className="b3-ch">PAYMENT DETAILS</div>
            <table className="b3-t pay"><tbody>
              <tr><th colSpan={4} className="mode">Purchase Mode (Cash / Finance) : <Box on={!s.is_finance} />Cash <Box on={!!s.is_finance} />Finance
                {s.is_finance ? <span className="fin"> — {s.finance_partner}{s.loan_agreement_no ? ` · Loan agreement ${s.loan_agreement_no}` : ''}</span> : null}</th></tr>
              <tr><th>Down Payment :</th><td>{s.is_finance ? inr(s.down_payment) : '—'}</td><th className="nar">EMI :</th><td>{s.is_finance && s.emi ? `${inr(s.emi)} × ${s.tenure || '—'} months` : '—'}</td></tr>
              <tr><th>Paid (Cash / UPI) :</th><td colSpan={3}>{`Cash ${inr(s.recv_cash)} · UPI ${inr(s.recv_upi)}${Number(s.recv_account) ? ` · A/C ${inr(s.recv_account)}` : ''}${Number(s.collected_later) ? ` · Later ${inr(s.collected_later)}` : ''} = ${inr(totalPaid)}`}</td></tr>
              <tr><th>Due (if any) :</th><td>{s.payment_due > 0 ? inr(s.payment_due) : 'Nil'}</td><th className="nar">Due Payment Date :</th><td>{s.payment_due > 0 && s.next_payment_date ? dmy(s.next_payment_date) : '—'}</td></tr>
              <tr><th>Amount in Words :</th><td colSpan={3}>{inWords(s.total_receivable)}</td></tr>
            </tbody></table>
          </div>

          <div className="b3-imp"><b>IMPORTANT:</b><span>Please verify the vehicle details, condition and payment particulars before signing this invoice.</span></div>
          <div className="b3-isig"><div>Customer’s Signature</div><BikeArt /><div>For B.K. Motors</div></div>
          <footer className="b3-ifoot"><span>B.K. MOTORS</span>|<span>Chandpara Station Road</span>|<span>{phonePretty}</span></footer>
        </section>
      )}

      {/* ---------------- DELIVERY NOTE ---------------- */}
      {show('delivery') && (
        <section className="b3-page b3-dn">
          <header className="b3-dhead">
            <Brand b={b} />
            <div className="b3-meta"><div>Date: <b>{dmy(s.sale_date)}</b></div><div>Invoice No: <b>{s.invoice_no}</b></div></div>
          </header>
          <div className="b3-pill"><span>DELIVERY NOTE</span></div>
          <div className="b3-addr"><Ic n="pin" />{b.address}</div>

          <Tab icon="user">Customer Details</Tab>
          <F label="Customer’s Name :">{s.customer_name}</F>
          <F label="Address :">{s.address || ''}</F>
          <F label="Phone Number :">{s.phone}</F>

          <Tab icon="money">Purchase Information</Tab>
          <F label="Purchase Mode :">{s.is_finance ? `Finance — ${s.finance_partner}` : 'Cash'}</F>
          <F label="Loan Agreement No :">{s.loan_agreement_no || ''}</F>

          <Tab icon="bike">Vehicle Details</Tab>
          <div className="b3-f"><span className="b3-fl">Vehicle Type :</span><span className="b3-fv plain">Bike ( {tickTxt(s.vehicle_type === 'Bike')} ) / Scooty ( {tickTxt(s.vehicle_type === 'Scooty')} ) / Car ( {tickTxt(s.vehicle_type === 'Car')} )</span></div>
          <F label="Registration No :">{s.reg_number}</F>
          <F label="Make &amp; Model :">{s.make_model}</F>
          <F label="Color :">{s.colour}</F>
          <F label="Registration Date :">{s.reg_date ? dmy(s.reg_date) : s.reg_year || ''}</F>
          <F label="Engine Number :">{s.engine_no || ''}</F>
          <F label="Chassis Number :">{s.chassis_no || ''}</F>
          <F label="Odometer Reading (ODO) :">{odo}</F>

          <Tab icon="doc">Declaration by Buyer</Tab>
          <p className="b3-decl">I hereby confirm that I have taken delivery of the above-mentioned vehicle from BK Motors in good condition along with the related documents.</p>
          <p className="b3-decl">I declare that the vehicle has been inspected and accepted by me to my full satisfaction. I understand that from the date and time of delivery, I shall be solely responsible for any accident, traffic violations, legal issues, taxes, insurance, transfer of ownership, and any liabilities related to the vehicle.</p>
          <div className="b3-warn"><Ic n="warn" /><div><b>IMPORTANT :</b><i>Customer is requested to read this document carefully before signing.</i></div></div>

          <Tab icon="folder">Documents Handed Over</Tab>
          <div className="b3-docs">
            <span><Ic n="check" />RC : OG ( {tickTxt(h.rc === 'OG')} ) / Copy ( {tickTxt(h.rc === 'Copy')} )</span>
            <span><Ic n="check" />Second Key ( {tickTxt(h.key)} )</span>
            <span><Ic n="check" />Tax Receipt ( {tickTxt(h.tax)} )</span>
            <span><Ic n="check" />Insurance policy bond ( {tickTxt(h.insurance)} )</span>
            <span><Ic n="check" />PUC Certificate ( {tickTxt(h.puc)} )</span>
            <span><Ic n="check" />Invoice ( {tickTxt(h.invoice)} )</span>
          </div>
          <div className="b3-sig"><div>Buyer’s Signature</div><div>Seller’s Signature (For BK Motors)</div></div>
        </section>
      )}

      {/* ---------------- TERMS (Bengali) ---------------- */}
      {show('terms') && (
        <section className="b3-page b3-tc" lang="bn">
          <header className="b3-dhead">
            <Brand b={b} />
            <div className="b3-meta"><div>Date: <b>{dmy(s.sale_date)}</b></div><div>Invoice No.: <b>{s.invoice_no}</b></div></div>
          </header>
          <div className="b3-pill bn"><span>গাড়ি বিক্রয় চুক্তিপত্র<small>(Terms &amp; Conditions)</small></span></div>
          <div className="b3-intro">{BN_INTRO.map((x) => <div key={x}>{x}</div>)}</div>
          {BN_TERMS.map((t) => (
            <div key={t.t} className="b3-tsec">
              <div className="b3-ttab"><span><Ic n={t.icon} />{t.t}</span></div>
              <div className="b3-tbody">
                {t.p.map((x) => <p key={x}>{x}</p>)}
                {t.list && <ul className="b3-list">{t.list.map((x) => <li key={x}>{x}</li>)}</ul>}
                {t.table && (
                  <table className="b3-bb">
                    <thead><tr><th colSpan={2}>{t.table.title}</th></tr><tr><th>{t.table.head[0]}</th><th>{t.table.head[1]}</th></tr></thead>
                    <tbody>{t.table.rows.map(([a, c]) => <tr key={a}><td>{a}</td><td>{c}</td></tr>)}</tbody>
                    <tfoot><tr><td colSpan={2}>{t.table.foot}</td></tr></tfoot>
                  </table>
                )}
                {t.note && <div className="b3-note"><Ic n="info" /><span>{t.note}</span></div>}
              </div>
            </div>
          ))}
          <div className="b3-tfoot">
            <div className="sigl">ক্রেতার স্বাক্ষর<br /><small>(পড়ে ও সম্মত হয়ে)</small></div>
            <div className="mid"><span className="b3-thanks">ধন্যবাদ - BK Motors</span><i>আপনার বিশ্বাস, আমাদের দায়িত্ব</i></div>
            <div className="sigl">BK Motors-এর পক্ষে<br /><small>(বিক্রেতার স্বাক্ষর)</small></div>
          </div>
          <div className="b3-stripes" />
        </section>
      )}
    </div>
  );
}
