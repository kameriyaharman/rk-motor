import { useEffect, useState } from 'react';
import { api, hasToken, setLogoutHandler, setToken } from '../../src/api';
import { Err } from '../../src/components/ui';
import { inr } from '../../src/format';

/* ---------------- schema of editable website content ---------------- */
const ICONS = ['exchange', 'finance', 'quality', 'shield', 'doc', 'rto', 'challan', 'licence', 'refresh', 'tax', 'motorcycle', 'scooter', 'sell', 'wrench', 'gift', 'phone', 'km', 'ev', 'user', 'home', 'search'];
const T = (label, extra) => ({ t: 'text', label, ...extra });
const A = (label, extra) => ({ t: 'area', label, ...extra });
const IMG = (label) => ({ t: 'image', label });
const ICON = { t: 'icon', label: 'Icon' };
const LIST = (label, item, add) => ({ t: 'list', label, item, add });

const HOME = {
  topline: T('Top strip text (above the menu)'),
  hero: { t: 'group', label: 'Hero (first screen)', fields: { eyebrow: T('Small line above title'), title: T('Title — first line'), highlight: T('Title — red second line'), subtitle: A('Text under title') } },
  home_services: { t: 'group', label: '“Everything under one roof” cards', fields: { eyebrow: T('Small heading'), title: T('Heading'), items: LIST('Cards', { icon: ICON, title: T('Title'), text: A('Text'), image: IMG('Photo') }, { icon: 'quality', title: 'New service', text: '', image: '' }) } },
  standard: { t: 'group', label: '“The BK standard” section', fields: { eyebrow: T('Small heading'), title: T('Heading'), text: A('Text'), image: IMG('Photo'), points: LIST('Points', { title: T('Title'), text: A('Text') }, { title: '', text: '' }) } },
  finance: { t: 'group', label: 'Finance & EMI section', fields: { eyebrow: T('Small heading'), title: T('Heading'), text: A('Text'), image: IMG('Background photo') } },
  sell_cta: { t: 'group', label: 'Sell / exchange banner (bottom of home)', fields: { title: T('Heading'), text: T('Text') } },
};
const PAGE = { eyebrow: T('Small heading'), title: T('Page title'), subtitle: A('Text under title'), image: IMG('Header photo') };
const PAGES = { pages: { t: 'group', label: 'Page headers', fields: Object.fromEntries([['vehicles', 'Vehicles (Buy your bike)'], ['sell', 'Sell / Exchange'], ['finance', 'Finance'], ['services', 'Services'], ['gallery', 'Gallery'], ['about', 'About'], ['contact', 'Contact'], ['terms', 'Terms & conditions']].map(([k, l]) => [k, { t: 'group', label: l, fields: PAGE }])) } };
const SERVICES = { services_page: { t: 'group', label: 'Services page cards', fields: { items: LIST('Services', { icon: ICON, title: T('Title'), text: A('Text'), link: T('Link (optional, e.g. /finance/)') }, { icon: 'quality', title: 'New service', text: '', link: '' }) } } };
const ABOUT = { about: { t: 'group', label: 'About page', fields: {
  intro: A('Intro (leave an empty line between paragraphs)', { rows: 7 }), image: IMG('Photo'),
  solutions_title: T('Solutions heading'), solutions_text: A('Solutions text'),
  solutions: LIST('Solution cards', { icon: ICON, title: T('Title'), text: A('Text') }, { icon: 'quality', title: '', text: '' }),
  sections: LIST('Text sections', { title: T('Heading'), text: A('Text (empty line = new paragraph)', { rows: 6 }) }, { title: '', text: '' }),
  why_title: T('“Why choose” heading'), why: { t: 'lines', label: '“Why choose” points (one per line)' },
  closing: A('Closing text', { rows: 4 }),
} } };
const TESTI = { testimonials: { t: 'group', label: 'Customer reviews (shown on home page when at least one is added)', fields: { title: T('Heading'), items: LIST('Reviews', { name: T('Customer name'), place: T('Place'), rating: { t: 'text', label: 'Stars (1–5)' }, text: A('Review'), photo: IMG('Customer photo (optional)') }, { name: '', place: '', rating: '5', text: '', photo: '' }) } } };

const SETTINGS = [
  ['Contact', [['phone', 'Phone (shown on website)'], ['whatsapp', 'WhatsApp number with 91 (e.g. 918436325990)'], ['whatsapp_link', 'WhatsApp business link (wa.me/message/…)'], ['email', 'Email'], ['address', 'Address', 'area'], ['timings', 'Timings']]],
  ['Social & map', [['facebook', 'Facebook page link'], ['youtube', 'YouTube channel link'], ['map_link', 'Google Maps location link'], ['map_embed', 'Google Maps embed link (optional, iframe src)']]],
  ['Offer banner & numbers', [['offer_title', 'Offer title (empty = hide banner)'], ['offer_text', 'Offer text', 'area'], ['stat_delivered', 'Vehicles delivered (e.g. 1800+)'], ['stat_rc_days', 'RC transfer days']]],
  ['EMI calculator (BK Motors method)', [['emi_processing', 'Processing fee % of loan (e.g. 6)'], ['emi_insurance', 'Body insurance ₹ flat (e.g. 1800)'], ['emi_rate', 'Interest % per year, flat (e.g. 14)']]],
];

/* ---------------- field renderers ---------------- */
function ImageField({ label, value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const up = async (f) => {
    if (!f) return;
    setBusy(true); setErr('');
    try { const fd = new FormData(); fd.append('image', f); onChange((await api('site-admin/image', { method: 'POST', form: fd })).url); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="field wide"><label>{label}</label>
      <div className="imgf">
        <div className="pv" style={{ backgroundImage: value ? `url(${value})` : undefined }} />
        <div className="col">
          <label className="btn" style={{ alignSelf: 'flex-start' }}>{busy ? 'Uploading…' : '⬆ Upload photo'}<input type="file" accept="image/*" hidden onChange={(e) => up(e.target.files[0])} /></label>
          <input value={value || ''} placeholder="or paste an image link" onChange={(e) => onChange(e.target.value)} />
          {err && <small className="neg">{err}</small>}
        </div>
      </div>
    </div>
  );
}

function Fields({ schema, value, onChange }) {
  const set = (k, v) => onChange({ ...value, [k]: v });
  return (
    <div className="fgrid">
      {Object.entries(schema).map(([k, f]) => {
        const v = value?.[k];
        if (f.t === 'text') return <div className="field" key={k}><label>{f.label}</label><input value={v ?? ''} onChange={(e) => set(k, e.target.value)} /></div>;
        if (f.t === 'area') return <div className="field wide" key={k}><label>{f.label}</label><textarea rows={f.rows || 3} value={v ?? ''} onChange={(e) => set(k, e.target.value)} /></div>;
        if (f.t === 'icon') return <div className="field" key={k}><label>{f.label}</label><select value={v || ''} onChange={(e) => set(k, e.target.value)}>{ICONS.map((i) => <option key={i}>{i}</option>)}</select></div>;
        if (f.t === 'image') return <ImageField key={k} label={f.label} value={v} onChange={(x) => set(k, x)} />;
        if (f.t === 'lines') return <div className="field wide" key={k}><label>{f.label}</label><textarea rows={6} value={(v || []).join('\n')} onChange={(e) => set(k, e.target.value.split('\n'))} onBlur={(e) => set(k, e.target.value.split('\n').map((x) => x.trim()).filter(Boolean))} /></div>;
        if (f.t === 'group') return <div className="field wide" key={k}><div className="section-t">{f.label}</div><Fields schema={f.fields} value={v || {}} onChange={(x) => set(k, x)} /></div>;
        if (f.t === 'list') {
          const arr = v || [];
          const upd = (i, x) => set(k, arr.map((a, j) => (j === i ? x : a)));
          const move = (i, d) => { const a = [...arr]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); set(k, a); };
          return (
            <div className="field wide" key={k}><label>{f.label}</label>
              {arr.map((it, i) => (
                <div className="item" key={i}>
                  <div className="item-h">#{i + 1}<span className="sp" />
                    <button className="btn small" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                    <button className="btn small" disabled={i === arr.length - 1} onClick={() => move(i, 1)}>↓</button>
                    <button className="btn small danger" onClick={() => confirm('Remove this item?') && set(k, arr.filter((_, j) => j !== i))}>Remove</button>
                  </div>
                  <Fields schema={f.item} value={it} onChange={(x) => upd(i, x)} />
                </div>
              ))}
              <button className="btn" onClick={() => set(k, [...arr, { ...f.add }])}>＋ Add</button>
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

/* ---------------- tabs that save to content/settings ---------------- */
function ContentTab({ schema, data, setData, def }) {
  return Object.entries(schema).map(([k, f]) => (
    <div className="blk" key={k}>
      <h3>{f.label}<button className="btn small" onClick={() => confirm(`Reset “${f.label}” to the original text & photos?`) && setData({ ...data, content: { ...data.content, [k]: def[k] } })}>Reset to original</button></h3>
      {f.t === 'group' ? <Fields schema={f.fields} value={data.content[k]} onChange={(x) => setData({ ...data, content: { ...data.content, [k]: x } })} />
        : <Fields schema={{ [k]: f }} value={data.content} onChange={(x) => setData({ ...data, content: { ...data.content, ...x } })} />}
    </div>
  ));
}

function SettingsTab({ data, setData }) {
  const set = (k, v) => setData({ ...data, settings: { ...data.settings, [k]: v } });
  return SETTINGS.map(([title, fields]) => (
    <div className="blk" key={title}><h3>{title}</h3>
      <div className="fgrid">{fields.map(([k, l, t]) => (
        <div className={'field' + (t ? ' wide' : '')} key={k}><label>{l}</label>
          {t ? <textarea value={data.settings[k] || ''} onChange={(e) => set(k, e.target.value)} /> : <input value={data.settings[k] || ''} onChange={(e) => set(k, e.target.value)} />}
        </div>
      ))}</div>
    </div>
  ));
}

/* ---------------- tabs that save immediately ---------------- */
function Logos() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [nw, setNw] = useState({ kind: 'finance', name: '' });
  const load = () => api('partners').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const run = async (fn) => { setErr(''); try { await fn(); load(); } catch (e) { setErr(e.message); } };
  return (
    <>
      <Err msg={err} />
      {[['finance', 'Finance partners'], ['insurance', 'Insurance partners'], ['brand', 'Brands we deal with']].map(([k, l]) => (
        <div className="blk" key={k}><h3>{l}</h3>
          <div className="photos">
            {list.filter((p) => p.kind === k).map((p) => (
              <div key={p.id} className="ph" style={{ width: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#111', fontSize: 12, textAlign: 'center' }}>
                {p.logo_url ? <img src={p.logo_url} alt={p.name} style={{ objectFit: 'contain' }} /> : p.name}
                <button title="Remove" onClick={() => confirm(`Remove ${p.name}?`) && run(() => api(`partners/${p.id}`, { method: 'DELETE' }))}>✕</button>
                <label title="Upload logo" style={{ position: 'absolute', bottom: 3, right: 3, background: 'rgba(0,0,0,.7)', color: '#fff', borderRadius: 6, padding: '0 6px', cursor: 'pointer' }}>
                  ⬆ logo<input type="file" accept="image/*" hidden onChange={(e) => { const fd = new FormData(); fd.append('logo', e.target.files[0]); run(() => api(`partners/${p.id}`, { method: 'POST', form: fd })); }} />
                </label>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="blk"><h3>Add</h3>
        <div className="toolbar">
          <select value={nw.kind} onChange={(e) => setNw({ ...nw, kind: e.target.value })}><option value="finance">Finance partner</option><option value="insurance">Insurance partner</option><option value="brand">Brand</option></select>
          <input placeholder="Name" value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} />
          <button className="btn primary" onClick={() => run(async () => { const fd = new FormData(); fd.append('kind', nw.kind); fd.append('name', nw.name); await api('partners', { method: 'POST', form: fd }); setNw({ ...nw, name: '' }); })}>＋ Add</button>
        </div>
      </div>
    </>
  );
}

function Gallery() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [cat, setCat] = useState('Handovers');
  const [cap, setCap] = useState('');
  const [video, setVideo] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api('gallery').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const run = async (fn) => { setErr(''); setBusy(true); try { await fn(); load(); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  return (
    <>
      <Err msg={err} />
      <div className="blk"><h3>Add to gallery</h3>
        <div className="toolbar">
          <select value={cat} onChange={(e) => setCat(e.target.value)}><option>Handovers</option><option>Showroom</option><option>Videos</option></select>
          <input placeholder="Caption (optional)" value={cap} onChange={(e) => setCap(e.target.value)} />
          {cat === 'Videos'
            ? <><input placeholder="YouTube / Instagram link" value={video} onChange={(e) => setVideo(e.target.value)} style={{ flex: 1 }} /><button className="btn primary" onClick={() => run(async () => { const fd = new FormData(); fd.append('category', 'Videos'); fd.append('video_url', video); fd.append('caption', cap); await api('gallery', { method: 'POST', form: fd }); setVideo(''); setCap(''); })}>＋ Add video</button></>
            : <label className="btn primary">{busy ? 'Uploading…' : '＋ Upload photos'}<input type="file" accept="image/*" multiple hidden onChange={(e) => run(async () => { const fd = new FormData(); fd.append('category', cat); fd.append('caption', cap); [...e.target.files].forEach((f) => fd.append('photos[]', f)); await api('gallery', { method: 'POST', form: fd }); setCap(''); })} /></label>}
        </div>
      </div>
      {['Handovers', 'Showroom', 'Videos'].map((c) => (
        <div className="blk" key={c}><h3>{c} ({list.filter((g) => g.category === c).length})</h3>
          <div className="photos">
            {list.filter((g) => g.category === c).map((g) => (
              <div className="ph" key={g.id} title={g.caption || ''}>
                {g.url ? <img src={g.url} alt="" /> : <div style={{ padding: 6, fontSize: 11 }}>▶ {g.video_url}</div>}
                <button onClick={() => confirm('Remove from gallery?') && run(() => api(`gallery/${g.id}`, { method: 'DELETE' }))}>✕</button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function Vehicles() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(0);
  const load = () => api('site-admin/vehicles').then(setList).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const run = async (id, fn) => { setErr(''); setBusy(id); try { await fn(); await load(); } catch (e) { setErr(e.message); } finally { setBusy(0); } };
  if (!list) return <div className="muted">Loading…</div>;
  return (
    <div className="blk"><h3>Vehicles in stock</h3>
      <p className="hint">A vehicle shows on the website when its stock status is “Ready to sell” or “Booked”, it has a tag price (set in the ERP stock tab) and “Show on website” is on. Sold vehicles disappear automatically.</p>
      <Err msg={err} />
      {list.length === 0 && <div className="muted">No vehicles in stock yet — they come from the ERP Purchase tab.</div>}
      {list.map((v) => (
        <div className="vrow" key={v.id}>
          <div className="pv" style={{ backgroundImage: v.photo_urls[0] ? `url(${v.photo_urls[0]})` : undefined }} />
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <b>{v.make_model}</b><span className="muted">{v.stock_code} · {v.reg_year || '—'} · {inr(v.tag_price)}</span>
              <span className={'pill ' + (v.live ? 'green' : 'amber')}>{v.live ? 'Live on website' : 'Not on website'}</span><span className="pill">{v.status}</span>
            </div>
            <div className="checks" style={{ margin: '8px 0' }}>
              <label><input type="checkbox" checked={!!Number(v.show_on_website)} onChange={(e) => run(v.id, () => api(`site-admin/vehicles/${v.id}`, { method: 'PUT', body: { show_on_website: e.target.checked } }))} /> Show on website</label>
            </div>
            <div className="field"><textarea rows={2} placeholder="Description shown on the vehicle page" defaultValue={v.description || ''}
              onBlur={(e) => e.target.value !== (v.description || '') && run(v.id, () => api(`site-admin/vehicles/${v.id}`, { method: 'PUT', body: { description: e.target.value } }))} /></div>
            <div className="photos" style={{ marginTop: 8 }}>
              {v.photo_urls.map((u, i) => (
                <div className="ph" key={u}><img src={u} alt="" />
                  <button title="Remove" onClick={() => run(v.id, () => api(`vehicles/${v.id}/photos`, { method: 'PUT', body: { photos: v.photos.filter((_, j) => j !== i) } }))}>✕</button>
                  {i > 0 && <button title="Make cover" style={{ left: 3, right: 'auto', width: 'auto', borderRadius: 6, padding: '0 5px' }} onClick={() => { const p = [...v.photos]; const [x] = p.splice(i, 1); p.unshift(x); run(v.id, () => api(`vehicles/${v.id}/photos`, { method: 'PUT', body: { photos: p } })); }}>cover</button>}
                </div>
              ))}
              <label className="btn" style={{ alignSelf: 'center' }}>{busy === v.id ? 'Uploading…' : '＋ Photos'}<input type="file" accept="image/*" multiple hidden onChange={(e) => { const fd = new FormData(); [...e.target.files].forEach((f) => fd.append('photos[]', f)); run(v.id, () => api(`vehicles/${v.id}/photos`, { method: 'POST', form: fd })); }} /></label>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Users({ me }) {
  const [list, setList] = useState([]);
  const [err, setErr] = useState('');
  const [nw, setNw] = useState({ username: '', name: '', password: '' });
  const [pw, setPw] = useState({ current: '', new: '' });
  const [ok, setOk] = useState('');
  const load = () => me.role === 'admin' && api('users').then((u) => setList(u.filter((x) => x.role === 'website'))).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);
  const run = async (fn, m) => { setErr(''); setOk(''); try { await fn(); setOk(m || 'Saved'); load(); } catch (e) { setErr(e.message); } };
  return (
    <>
      <Err msg={err} />{ok && <div className="ok-msg">{ok}</div>}
      {me.role === 'admin' && (
        <div className="blk"><h3>Website editors</h3>
          <p className="hint">Website editors can only use this panel — they cannot open the ERP. ERP admins can log in here too.</p>
          {list.map((u) => <div className="kv" key={u.id}><span>{u.name} · <span className="muted">{u.username}</span> {!Number(u.active) && <span className="pill red">disabled</span>}</span>
            <button className="btn small" onClick={() => run(() => api(`users/${u.id}`, { method: 'PUT', body: { active: !Number(u.active) } }))}>{Number(u.active) ? 'Disable' : 'Enable'}</button></div>)}
          <div className="toolbar" style={{ marginTop: 10 }}>
            <input placeholder="User ID" value={nw.username} onChange={(e) => setNw({ ...nw, username: e.target.value })} />
            <input placeholder="Name" value={nw.name} onChange={(e) => setNw({ ...nw, name: e.target.value })} />
            <input placeholder="Password (min 6)" type="password" value={nw.password} onChange={(e) => setNw({ ...nw, password: e.target.value })} />
            <button className="btn primary" onClick={() => run(async () => { await api('users', { method: 'POST', body: { ...nw, role: 'website' } }); setNw({ username: '', name: '', password: '' }); }, 'Editor added')}>＋ Add editor</button>
          </div>
        </div>
      )}
      <div className="blk"><h3>Change my password</h3>
        <div className="toolbar">
          <input type="password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <input type="password" placeholder="New password" value={pw.new} onChange={(e) => setPw({ ...pw, new: e.target.value })} />
          <button className="btn" onClick={() => run(async () => { await api('auth/password', { method: 'POST', body: pw }); setPw({ current: '', new: '' }); }, 'Password changed')}>Change</button>
        </div>
      </div>
    </>
  );
}

/* ---------------- shell ---------------- */
const TABS = [
  ['home', 'Home page'], ['pages', 'Page headers'], ['services', 'Services'], ['about', 'About'], ['reviews', 'Reviews'],
  ['contact', 'Contact, social & offer'], ['vehicles', 'Vehicles on website'], ['gallery', 'Gallery'], ['logos', 'Logos'], ['users', 'Users & password'],
];
const SAVE_TABS = ['home', 'pages', 'services', 'about', 'reviews', 'contact'];

function Login({ onLogin }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try {
      const r = await api('auth/login', { method: 'POST', body: { username: u, password: p } });
      if (!['admin', 'website'].includes(r.user.role)) { setErr('This login cannot edit the website'); return; }
      setToken(r.token); onLogin(r.user);
    } catch (x) { setErr(x.message); }
  };
  return (
    <div className="login"><form onSubmit={submit}>
      <div className="brand"><img src="./logo.png" alt="BK Motors" className="login-logo" /></div>
      <h3 style={{ textAlign: 'center', margin: '0 0 14px' }}>Website Admin</h3>
      <Err msg={err} />
      <div className="field"><label>User ID</label><input autoCapitalize="none" value={u} onChange={(e) => setU(e.target.value)} /></div>
      <div className="field"><label>Password</label><input type="password" value={p} onChange={(e) => setP(e.target.value)} /></div>
      <button className="btn primary">Log in</button>
    </form></div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!hasToken());
  const [tab, setTab] = useState('home');
  const [data, setData] = useState(null);
  const [saved, setSaved] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => { setLogoutHandler(() => setUser(null)); }, []);
  useEffect(() => {
    if (!hasToken()) return;
    api('auth/me').then((r) => (['admin', 'website'].includes(r.user.role) ? setUser(r.user) : setToken(null))).catch(() => {}).finally(() => setReady(true));
  }, []);
  const load = () => api('site-admin').then((d) => { setData(d); setSaved(JSON.stringify([d.settings, d.content])); }).catch((e) => setErr(e.message));
  useEffect(() => { if (user) load(); }, [user]);

  if (!ready) return <div className="login"><div className="muted">Loading…</div></div>;
  if (!user) return <Login onLogin={setUser} />;
  const dirty = data && JSON.stringify([data.settings, data.content]) !== saved;
  const save = async () => {
    setBusy(true); setErr(''); setMsg('');
    try { await api('site-admin', { method: 'PUT', body: { settings: data.settings, content: data.content } }); setSaved(JSON.stringify([data.settings, data.content])); setMsg('Saved — the website shows the changes now'); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const logout = () => { api('auth/logout', { method: 'POST' }).catch(() => {}); setToken(null); setUser(null); };
  const go = (t) => { if (dirty && !SAVE_TABS.includes(t) && !confirm('You have unsaved changes. Leave without saving?')) return; setTab(t); setMsg(''); };

  return (
    <>
      <div className="adm-top">
        <img src="./logo.png" alt="" /><b>BK <span>MOTORS</span> · Website Admin</b><span className="sp" />
        <a className="btn small" href="/" target="_blank" rel="noreferrer">View website ↗</a>
        <span className="userchip">{user.name}</span>
        <button className="btn small" onClick={logout}>Log out</button>
      </div>
      <div className="adm-nav">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}</div>
      <div className="adm-body">
        <Err msg={err} />
        {!data ? <div className="muted">Loading…</div> : <>
          {tab === 'home' && <ContentTab schema={HOME} data={data} setData={setData} def={data.default} />}
          {tab === 'pages' && <ContentTab schema={PAGES} data={data} setData={setData} def={data.default} />}
          {tab === 'services' && <ContentTab schema={SERVICES} data={data} setData={setData} def={data.default} />}
          {tab === 'about' && <ContentTab schema={ABOUT} data={data} setData={setData} def={data.default} />}
          {tab === 'reviews' && <ContentTab schema={TESTI} data={data} setData={setData} def={data.default} />}
          {tab === 'contact' && <SettingsTab data={data} setData={setData} />}
        </>}
        {tab === 'vehicles' && <Vehicles />}
        {tab === 'gallery' && <Gallery />}
        {tab === 'logos' && <Logos />}
        {tab === 'users' && <Users me={user} />}
      </div>
      {SAVE_TABS.includes(tab) && data && (
        <div className="adm-save">
          {dirty ? <span className="dirty">● Unsaved changes</span> : <span className="muted" style={{ marginRight: 'auto' }}>{msg || 'All changes saved'}</span>}
          <button className="btn" disabled={!dirty} onClick={() => { setData({ ...data, ...JSON.parse(JSON.stringify({ settings: JSON.parse(saved)[0], content: JSON.parse(saved)[1] })) }); }}>Undo changes</button>
          <button className="btn primary" disabled={!dirty || busy} onClick={save}>{busy ? 'Saving…' : 'Save & publish'}</button>
        </div>
      )}
    </>
  );
}
