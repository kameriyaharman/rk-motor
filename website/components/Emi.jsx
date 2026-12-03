'use client';
import { useState } from 'react';
import Link from 'next/link';
import { emi, inr } from '@/lib/api';
import { useSite } from '@/lib/site';

export default function Emi({ price = 88000, down = 30000, compact }) {
  const rate = useSite().settings.emi_rate;
  const [p, setP] = useState(price);
  const [d, setD] = useState(down);
  const [t, setT] = useState(24);
  const loan = Math.max(0, p - d);
  const e = emi(loan, t, rate);
  return (
    <div className="card emi">
      <h4>EMI calculator</h4>
      <label>Vehicle price · <b>{inr(p)}</b><input type="range" min="20000" max="300000" step="1000" value={p} onChange={(x) => setP(+x.target.value)} /></label>
      <label>Down payment · <b>{inr(d)}</b><input type="range" min="0" max={p} step="1000" value={Math.min(d, p)} onChange={(x) => setD(+x.target.value)} /></label>
      <div className="chips">{[12, 18, 24, 36].map((m) => <button key={m} className={t === m ? 'on' : ''} onClick={() => setT(m)}>{m} m</button>)}</div>
      <div className="emi-out">
        {!compact && <div><small>Loan amount</small><b>{inr(loan)}</b></div>}
        <div><small>Approx. EMI</small><b className="big">{inr(e)}/month</b></div>
        {!compact && <div><small>Total payable</small><b>{inr(e * t)}</b></div>}
      </div>
      <Link href="/finance/#apply" className="btn red full">Apply for finance</Link>
      <p className="tiny">Indicative only at ~{rate}% p.a. Final rate, tenure &amp; approval decided by the lender.</p>
    </div>
  );
}
