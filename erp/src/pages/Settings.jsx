import { useEffect, useState } from 'react';
import { api } from '../api';
import { Err, useApp } from '../components/ui';
import { inr } from '../format';

const BIZ = [
  ['business_name', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone (printed on invoice)'], ['email', 'Email'],
  ['address', 'Address (printed on invoice)'], ['invoice_next', 'Next invoice number (e.g. SI/26/001)'],
];

function Section({ title, children }) { return <div className="card" style={{ marginBottom: 14 }}><h4>{title}</h4>{children}</div>; }

export default function Settings() {
  const { reloadMeta } = useApp();
  const [d, setD] = useState(null);
  const [s, setS] = useState({});
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [newAcc, setNewAcc] = useState({ name: '', opening_balance: '' });
  const [newFp, setNewFp] = useState('');
  const [pw, setPw] = useState({ current: '', new: '' });
  const [newUser, setNewUser] = useState({ username: '', name: '', password: '', role: 'admin' });
  const [reset, setReset] = useState({ password: '', confirm: '' });

  const load = () => {
    api('settings').then((r) => { setD(r); setS(r.settings); }).catch((e) => setErr(e.message));
    api('users').then(setUsers).catch(() => {});
  };
  useEffect(load, []);
  const run = async (fn, ok = 'Saved') => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); load(); reloadMeta(); } catch (e) { setErr(e.message); } };
  if (!d) return <><Err msg={err} /><div className="muted">Loading…</div></>;

  // invoice_next lives in settings but the API saves it through a separate allowed key list
  return (
    <>
      <Err msg={err} />{msg && <div className="ok-msg">{msg}</div>}
      <Section title="Business details (invoice)">
        <div className="fgrid">
          {BIZ.map(([k, l]) => <div className="field" key={k}><label>{l}</label><input value={s[k] ?? ''} onChange={(e) => setS({ ...s, [k]: e.target.value })} /></div>)}
        </div>
        <button className="btn primary" style={{ marginTop: 10 }} onClick={() => run(() => api('settings', { method: 'PUT', body: s }))}>Save details</button>
      </Section>

      <Section title="Cash & bank accounts (opening balance = balance on the day you start using the ERP)">
        {d.accounts.map((a) => (
          <div className="kv" key={a.id}>
            <span>{a.type === 'cash' ? '💵' : '🏛'} {a.name} {!Number(a.active) && <span className="pill">hidden</span>}</span>
            <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span className="muted">Opening</span>
              <input className="input" style={{ width: 120 }} type="number" defaultValue={a.opening_balance} onBlur={(e) => e.target.value !== String(a.opening_balance) && run(() => api(`accounts/${a.id}`, { method: 'PUT', body: { opening_balance: e.target.value } }), 'Opening balance saved')} />
              <button className="btn small" onClick={() => run(() => api(`accounts/${a.id}`, { method: 'PUT', body: { active: !Number(a.active) } }))}>{Number(a.active) ? 'Hide' : 'Show'}</button>
            </span>
          </div>
        ))}
        <div className="toolbar" style={{ marginTop: 10 }}>
          <input placeholder="New bank name" value={newAcc.name} onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })} />
          <input placeholder="Opening balance" type="number" value={newAcc.opening_balance} onChange={(e) => setNewAcc({ ...newAcc, opening_balance: e.target.value })} />
          <button className="btn" onClick={() => run(async () => { await api('accounts', { method: 'POST', body: { ...newAcc, type: 'bank' } }); setNewAcc({ name: '', opening_balance: '' }); })}>＋ Add bank</button>
        </div>
      </Section>

      <Section title="Finance companies (selling modes in Sales)">
        {d.finance_partners.map((p) => (
          <div className="kv" key={p.id}><span>{p.name} {!Number(p.active) && <span className="pill">hidden</span>}</span>
            <button className="btn small" onClick={() => run(() => api(`finance-partners/${p.id}`, { method: 'PUT', body: { active: !Number(p.active) } }))}>{Number(p.active) ? 'Hide' : 'Show'}</button></div>
        ))}
        <div className="toolbar" style={{ marginTop: 10 }}>
          <input placeholder="e.g. Bike Bazar" value={newFp} onChange={(e) => setNewFp(e.target.value)} />
          <button className="btn" onClick={() => run(async () => { await api('finance-partners', { method: 'POST', body: { name: newFp } }); setNewFp(''); })}>＋ Add</button>
        </div>
      </Section>

      <Section title="Website">
        <p className="muted" style={{ marginTop: 0 }}>Website text, photos, offer, contact & social links, logos, gallery and reviews are edited in the separate website admin panel.</p>
        <a className="btn primary" href="../admin/" target="_blank" rel="noreferrer">Open website admin ↗</a>
      </Section>

      <Section title="Admin users">
        {users.filter((u) => u.role === 'admin').map((u) => (
          <div className="kv" key={u.id}><span>{u.name} · <span className="muted">{u.username}</span> {!Number(u.active) && <span className="pill red">disabled</span>}</span>
            <button className="btn small" onClick={() => run(() => api(`users/${u.id}`, { method: 'PUT', body: { active: !Number(u.active) } }))}>{Number(u.active) ? 'Disable' : 'Enable'}</button></div>
        ))}
        <div className="toolbar" style={{ marginTop: 10 }}>
          <input placeholder="User ID" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
          <input placeholder="Name" value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
          <input placeholder="Password" type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
          <button className="btn" onClick={() => run(async () => { await api('users', { method: 'POST', body: newUser }); setNewUser({ username: '', name: '', password: '', role: 'admin' }); }, 'Admin added')}>＋ Add admin</button>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>Staff logins are created from Staff & Salary → Register / Edit staff.</p>
      </Section>

      <Section title="Change my password">
        <div className="toolbar">
          <input type="password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <input type="password" placeholder="New password" value={pw.new} onChange={(e) => setPw({ ...pw, new: e.target.value })} />
          <button className="btn" onClick={() => run(async () => { await api('auth/password', { method: 'POST', body: pw }); setPw({ current: '', new: '' }); }, 'Password changed')}>Change</button>
        </div>
      </Section>
      <Section title="⚠ Fresh start — remove all entry data">
        <p className="muted" style={{ marginTop: 0 }}>Deletes every purchase, stock, repair, sale, finance, name transfer, insurance, expense, cash/bank entry, lead, attendance and salary entry. Business details, cash & bank accounts (with opening balance), finance companies, staff, logins and the website content stay. Invoice numbers restart from SI/{new Date().getFullYear().toString().slice(2)}/001. This cannot be undone.</p>
        <div className="toolbar">
          <input type="password" placeholder="Your admin password" value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value })} />
          <input placeholder='Type DELETE' value={reset.confirm} onChange={(e) => setReset({ ...reset, confirm: e.target.value })} />
          <button className="btn danger" disabled={reset.confirm !== 'DELETE' || !reset.password}
            onClick={() => confirm('Really delete ALL entry data? This cannot be undone.') && run(async () => { await api('reset-data', { method: 'POST', body: reset }); setReset({ password: '', confirm: '' }); }, 'All entry data removed — you can start entering from the beginning')}>Delete all entries</button>
        </div>
      </Section>
      <p className="muted" style={{ fontSize: 12 }}>Opening balances total: {inr(d.accounts.reduce((a, x) => a + Number(x.opening_balance), 0))}</p>
    </>
  );
}
