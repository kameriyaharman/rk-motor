'use client';
import { Ic } from '@/components/Icons';
import { useState } from 'react';
import { post } from '@/lib/api';

/*
 * Every form posts to /public/enquiry → new lead (source: Website) in the ERP Leads tab.
 * fields: [{ name, label, type, options, required, placeholder, wide }]
 */
export default function EnquiryForm({ kind, fields, extra = {}, button = 'Send enquiry', photos, kinds }) {
  const [k, setK] = useState(kind);
  const [f, setF] = useState({});
  const [files, setFiles] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (n, v) => setF({ ...f, [n]: v });
  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    if (!/^[6-9]\d{9}$/.test(f.phone || '')) { setMsg({ err: 'Please enter a valid 10-digit mobile number' }); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries({ ...extra, ...f, kind: k }).forEach(([a, b]) => b !== undefined && b !== '' && fd.append(a, b));
      files.forEach((x) => fd.append('photos[]', x));
      const r = await post('public/enquiry', fd);
      setMsg({ ok: r.message }); setF({}); setFiles([]);
    } catch (x) { setMsg({ err: x.message }); } finally { setBusy(false); }
  };
  return (
    <form className="form" onSubmit={submit}>
      {kinds && <div className="chips">{kinds.map(([v, l]) => <button type="button" key={v} className={k === v ? 'on' : ''} onClick={() => setK(v)}>{l}</button>)}</div>}
      <div className="fg">
        {fields.map((x) => (
          <label key={x.name} className={x.wide ? 'wide' : ''}>
            <span>{x.label}{x.required && ' *'}</span>
            {x.type === 'select' ? (
              <select required={x.required} value={f[x.name] || ''} onChange={(e) => set(x.name, e.target.value)}>
                <option value="">Select</option>{x.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : x.type === 'textarea' ? <textarea rows={3} value={f[x.name] || ''} placeholder={x.placeholder} onChange={(e) => set(x.name, e.target.value)} />
              : <input type={x.type === 'phone' ? 'tel' : x.type || 'text'} inputMode={x.type === 'phone' || x.type === 'number' ? 'numeric' : undefined}
                maxLength={x.type === 'phone' ? 10 : undefined} required={x.required} placeholder={x.placeholder} value={f[x.name] || ''}
                onChange={(e) => set(x.name, x.type === 'phone' ? e.target.value.replace(/\D/g, '') : e.target.value)} />}
          </label>
        ))}
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" onChange={(e) => set('website', e.target.value)} />
      </div>
      {photos && (
        <label className="upload"><Ic n="camera" /> {files.length ? `${files.length} photo(s) selected` : photos}
          <input type="file" accept="image/*" multiple hidden onChange={(e) => setFiles([...e.target.files].slice(0, 6))} />
        </label>
      )}
      {msg?.ok && <div className="ok"><Ic n="check" /> {msg.ok}</div>}
      {msg?.err && <div className="bad">{msg.err}</div>}
      <button className="btn red full" disabled={busy}>{busy ? 'Sending…' : button}</button>
    </form>
  );
}
