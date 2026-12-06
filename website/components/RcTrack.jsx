'use client';
import { Ic } from '@/components/Icons';
import { useState } from 'react';
import { get } from '@/lib/api';

export default function RcTrack() {
  const [reg, setReg] = useState('');
  const [phone, setPhone] = useState('');
  const [r, setR] = useState(null);
  const [err, setErr] = useState('');
  const go = async (e) => {
    e.preventDefault(); setErr(''); setR(null);
    try { setR(await get('public/rc-track', { reg, phone })); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="card" id="rc-track">
      <h4>Track your RC transfer</h4>
      <form onSubmit={go} className="form"><div className="fg">
        <label><span>Registration number</span><input value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="WB24AB7781" required /></label>
        <label><span>Phone used at purchase</span><input value={phone} inputMode="numeric" maxLength={10} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="10 digits" required /></label>
      </div><button className="btn red full">Track</button></form>
      {err && <div className="bad" style={{ marginTop: 12 }}>{err}</div>}
      {r && <div className="track">{r.steps.map((s, i) => <div key={s} className={i < r.step ? 'on' : ''}><i>{i < r.step ? <Ic n="check" /> : i + 1}</i>{s}</div>)}</div>}
    </div>
  );
}
