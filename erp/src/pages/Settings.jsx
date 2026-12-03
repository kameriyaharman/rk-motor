import { useEffect, useState } from 'react';
import { api } from '../api';
import { Err, useApp } from '../components/ui';
import { inr } from '../format';

const BIZ = [
  ['business_name', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone (shown on website & invoice)'], ['whatsapp', 'WhatsApp number (with 91, e.g. 918436325990)'],
  ['email', 'Email'], ['whatsapp_link', 'WhatsApp business link (wa.me/message/…)'], ['facebook', 'Facebook page link'], ['youtube', 'YouTube channel link'], ['map_link', 'Google Maps location link'], ['address', 'Address'], ['timings', 'Timings'], ['stat_delivered', 'Vehicles delivered (e.g. 1800+)'], ['stat_rc_days', 'RC transfer days (guaranteed)'],
  ['offer_title', 'Website offer title'], ['offer_text', 'Website offer text'], ['emi_rate', 'EMI calculator interest rate % (indicative)'],
  ['map_embed', 'Google Maps embed link (src of the iframe)'], ['invoice_next', 'Next invoice number'],
];

function Section({ title, children }) { return <div className="card" style={{ marginBottom: 14 }}><h4>{title}</h4>{children}</div>; }

export default function Settings() {
  const { reloadMeta } = useApp();
  const [d, setD] = useState(null);
  const [s, setS] = useState({});
  const [gallery, setGallery] = useState([]);
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [newAcc, setNewAcc] = useState({ name: '', opening_balance: '' });
  const [newFp, setNewFp] = useState('');
  const [newP, setNewP] = useState({ kind: 'finance', name: '' });
  const [gCat, setGCat] = useState('Handovers');
  const [video, setVideo] = useState('');
  const [pw, setPw] = useState({ current: '', new: '' });
  const [newUser, setNewUser] = useState({ username: '', name: '', password: '', role: 'admin' });

  const load = () => {
    api('settings').then((r) => { setD(r); setS(r.settings); }).catch((e) => setErr(e.message));
    api('gallery').then(setGallery).catch(() => {});
    api('users').then(setUsers).catch(() => {});
  };
  useEffect(load, []);
  const run = async (fn, ok = 'Saved') => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); load(); reloadMeta(); } catch (e) { setErr(e.message); } };
  if (!d) return <><Err msg={err} /><div className="muted">Loading…</div></>;

  // invoice_next lives in settings but the API saves it through a separate allowed key list
  return (
    <>
      <Err msg={err} />{msg && <div className="ok-msg">{msg}</div>}
      <Section title="Business & website details">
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

      <Section title="Website logos — finance partners, insurance partners, brands">
        {['finance', 'insurance', 'brand'].map((k) => (
          <div key={k} style={{ marginBottom: 8 }}>
            <div className="section-t">{k === 'brand' ? 'Brands we deal with' : k + ' partners'}</div>
            <div className="photos">
              {d.partners.filter((p) => p.kind === k).map((p) => (
                <div key={p.id} className="ph" style={{ width: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#111', fontSize: 12, textAlign: 'center' }}>
                  {p.logo_url ? <img src={p.logo_url} alt={p.name} style={{ objectFit: 'contain' }} /> : p.name}
                  <button title="Remove" onClick={() => confirm(`Remove ${p.name}?`) && run(() => api(`partners/${p.id}`, { method: 'DELETE' }))}>✕</button>
                  <label title="Upload logo" style={{ position: 'absolute', bottom: 3, right: 3, background: 'rgba(0,0,0,.7)', color: '#fff', borderRadius: 6, padding: '0 6px', cursor: 'pointer' }}>
                    ⬆<input type="file" accept="image/*" hidden onChange={(e) => { const fd = new FormData(); fd.append('logo', e.target.files[0]); run(() => api(`partners/${p.id}`, { method: 'POST', form: fd }), 'Logo uploaded'); }} />
                  </label>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="toolbar" style={{ marginTop: 10 }}>
          <select value={newP.kind} onChange={(e) => setNewP({ ...newP, kind: e.target.value })}><option value="finance">Finance partner</option><option value="insurance">Insurance partner</option><option value="brand">Brand</option></select>
          <input placeholder="Name" value={newP.name} onChange={(e) => setNewP({ ...newP, name: e.target.value })} />
          <button className="btn" onClick={() => run(async () => { const fd = new FormData(); fd.append('kind', newP.kind); fd.append('name', newP.name); await api('partners', { method: 'POST', form: fd }); setNewP({ ...newP, name: '' }); })}>＋ Add</button>
        </div>
      </Section>

      <Section title="Website gallery — handovers, showroom, videos">
        <div className="toolbar">
          <select value={gCat} onChange={(e) => setGCat(e.target.value)}><option>Handovers</option><option>Showroom</option><option>Videos</option></select>
          {gCat === 'Videos'
            ? <><input placeholder="YouTube / Instagram link" value={video} onChange={(e) => setVideo(e.target.value)} style={{ flex: 1 }} /><button className="btn" onClick={() => run(async () => { const fd = new FormData(); fd.append('category', 'Videos'); fd.append('video_url', video); await api('gallery', { method: 'POST', form: fd }); setVideo(''); })}>＋ Add video</button></>
            : <label className="btn primary">＋ Upload photos<input type="file" accept="image/*" multiple hidden onChange={(e) => { const fd = new FormData(); fd.append('category', gCat); [...e.target.files].forEach((f) => fd.append('photos[]', f)); run(() => api('gallery', { method: 'POST', form: fd }), 'Uploaded'); }} /></label>}
        </div>
        <div className="photos">
          {gallery.map((g) => (
            <div className="ph" key={g.id} title={g.category}>
              {g.url ? <img src={g.url} alt="" /> : <div style={{ padding: 6, fontSize: 11 }}>▶ {g.video_url}</div>}
              <button onClick={() => confirm('Remove from gallery?') && run(() => api(`gallery/${g.id}`, { method: 'DELETE' }))}>✕</button>
            </div>
          ))}
        </div>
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
      <p className="muted" style={{ fontSize: 12 }}>Opening balances total: {inr(d.accounts.reduce((a, x) => a + Number(x.opening_balance), 0))}</p>
    </>
  );
}
