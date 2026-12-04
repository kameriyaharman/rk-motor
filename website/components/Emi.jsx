'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { bkEmi, inr } from '@/lib/api';
import { useSite } from '@/lib/site';

// EMI the way BK Motors calculates it: loan + processing % + body insurance, flat yearly interest.
export default function Emi({ price = 90000, down = 20000, compact }) {
  const s = useSite().settings;
  const [p, setP] = useState(price);
  const [d, setD] = useState(down);
  const [t, setT] = useState(12);
  useEffect(() => { setP(price); setD(down); }, [price, down]);
  const r = bkEmi(Math.max(0, p - d), t, s);
  const yrs = t / 12;
  return (
    <div className="card emi">
      <h4>EMI calculator</h4>
      <label>Vehicle price · <b>{inr(p)}</b><input type="range" min="20000" max="300000" step="1000" value={p} onChange={(x) => setP(+x.target.value)} /></label>
      <label>Down payment · <b>{inr(Math.min(d, p))}</b><input type="range" min="0" max={p} step="1000" value={Math.min(d, p)} onChange={(x) => setD(+x.target.value)} /></label>
      <div className="chips">{[12, 18, 24, 30, 36].map((m) => <button key={m} className={t === m ? 'on' : ''} onClick={() => setT(m)}>{m} months</button>)}</div>
      <div className="emi-out">
        <div><small>Monthly EMI</small><b className="big">{inr(r.emi)}<span style={{ fontSize: 14, fontWeight: 500 }}> × {t}</span></b></div>
        <div><small>Total payable</small><b>{inr(r.total)}</b></div>
      </div>
      {!compact && (
        <div className="emi-break">
          <div><span>Loan amount</span><b>{inr(r.loan)}</b></div>
          <div><span>Processing fee ({r.proc}%)</span><b>+ {inr(r.processing)}</b></div>
          <div><span>Body insurance</span><b>+ {inr(r.insurance)}</b></div>
          <div className="sum"><span>Amount financed</span><b>{inr(r.financed)}</b></div>
          <div><span>Interest ({r.rate}% yearly flat × {yrs % 1 ? yrs.toFixed(1) : yrs} {yrs === 1 ? 'year' : 'years'})</span><b>+ {inr(r.interest)}</b></div>
          <div className="sum"><span>Total payable ÷ {t} months</span><b>{inr(r.emi)}/month</b></div>
        </div>
      )}
      <Link href="/finance/#apply" className="btn red full">Apply for finance</Link>
      <p className="tiny">Indicative. Final amount, rate &amp; approval decided by the finance company.</p>
    </div>
  );
}
