import { useEffect, useState } from 'react';
import { api } from '../api';
import { Err, useApp } from '../components/ui';

// What a staff member sees after logging in on the mobile app: today's attendance only.
export default function StaffHome({ embedded }) {
  const { user, logout } = useApp();
  const [d, setD] = useState(null);
  const [half, setHalf] = useState(false);
  const [err, setErr] = useState('');
  const [now, setNow] = useState(new Date());
  const load = () => api('attendance').then(setD).catch((e) => setErr(e.message));
  useEffect(() => { load(); const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);
  const mark = async (action) => {
    setErr('');
    try { await api('attendance/mark', { method: 'POST', body: { action, half_day: half } }); load(); } catch (e) { setErr(e.message); }
  };
  const t = d?.today;
  const s = d?.summary || {};
  return (
    <div className="staff-app">
      {!embedded && <div className="brand" style={{ border: 0, padding: '6px 0 14px', textAlign: 'center' }}><img src="./logo.png" alt="BK Motors" className="login-logo" /></div>}
      <div className="card">
        <div className="muted" style={{ fontSize: 12 }}>Staff · {d?.staff?.staff_code} · {d?.staff?.name || user.name}</div>
        <div style={{ textAlign: 'center', marginTop: 10 }} className="muted">Today</div>
        <div style={{ textAlign: 'center', fontWeight: 600 }}>{now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</div>
        <div className="big-time">{now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
        <div className="seg">
          <button className={!half ? 'on' : ''} onClick={() => setHalf(false)}>Full Day</button>
          <button className={half ? 'on' : ''} onClick={() => setHalf(true)}>Half Day</button>
        </div>
        <Err msg={err} />
        <button className="btn primary bigbtn" disabled={!!t?.in_time} onClick={() => mark('in')}>{t?.in_time ? `✓ Joined at ${t.in_time.slice(0, 5)}` : 'Mark joining time'}</button>
        <button className="btn bigbtn" disabled={!t?.in_time || !!t?.out_time} onClick={() => mark('out')}>{t?.out_time ? `✓ Left at ${t.out_time.slice(0, 5)}` : 'Mark leaving time'}</button>
        <p className="muted" style={{ fontSize: 12, textAlign: 'center' }}>Only today can be marked · only your own attendance · past dates locked · admin can modify</p>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h4>This month</h4>
        <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: 16 }}>
          <span className="att-P">P {s.P ?? 0}</span><span className="att-A">A {s.A ?? 0}</span><span className="att-WO">WO {s.WO ?? 0}</span><span className="att-HD">H/D {s.HD ?? 0}</span>
        </div>
      </div>
      {!embedded && <button className="btn ghost" style={{ width: '100%', marginTop: 14 }} onClick={logout}>Log out</button>}
    </div>
  );
}
