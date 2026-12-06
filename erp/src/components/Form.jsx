import { useEffect, useId, useRef, useState } from 'react';
import { api } from '../api';
import { useApp, Modal, Err } from './ui';
import { inr } from '../format';

/*
 * Config-driven form.
 * field: { name, label, type: text|number|money|date|select|textarea|phone|stock|calc|time|checkbox,
 *          options: 'accounts' | 'partners' | <meta.options key> | array, required, readonly, auto, wide,
 *          section, show(form), value(form) (for calc), onLookup(vehicle, form) (for stock), placeholder }
 */
export function useOptions() {
  const { meta } = useApp();
  return (opt) => {
    if (!opt) return [];
    if (Array.isArray(opt)) return opt.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
    if (opt === 'accounts') return meta.accounts.map((a) => ({ value: a.id, label: a.name }));
    if (opt === 'banks') return meta.accounts.filter((a) => a.type === 'bank').map((a) => ({ value: a.id, label: a.name }));
    if (opt === 'partners') return meta.finance_partners.map((p) => ({ value: p.id, label: p.name }));
    return (meta.options[opt] || []).map((o) => ({ value: o, label: o }));
  };
}

/** Stock ID box with live suggestions (stock ID, model, reg no) — picking one fills the rest of the form. */
function StockInput({ value, readOnly, onChange, onLookup }) {
  const id = useId();
  const [list, setList] = useState([]);
  const t = useRef();
  useEffect(() => {
    if (readOnly) return undefined;
    clearTimeout(t.current);
    t.current = setTimeout(() => api('vehicles/suggest', { query: { q: value || '' } }).then(setList).catch(() => {}), 200);
    return () => clearTimeout(t.current);
  }, [value, readOnly]);
  const pick = (v) => {
    const hit = list.find((x) => x.stock_code === v);
    onChange(v);
    if (hit && onLookup) onLookup(v);
  };
  return (
    <>
      <input value={value ?? ''} readOnly={readOnly} list={readOnly ? undefined : id} placeholder="Type stock ID, model or reg no" autoComplete="off"
        onChange={(e) => pick(e.target.value.toUpperCase())}
        onBlur={() => value && onLookup && onLookup(value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), onLookup && onLookup(value))} />
      <datalist id={id}>
        {list.map((x) => <option key={x.stock_code} value={x.stock_code}>{`${x.make_model}${x.reg_number ? ' · ' + x.reg_number : ''} · ${x.status}`}</option>)}
      </datalist>
    </>
  );
}

export function Field({ f, form, set, onLookup }) {
  const toOpts = useOptions();
  if (f.show && !f.show(form)) return null;
  const ro = typeof f.readonly === 'function' ? f.readonly(form) : f.readonly;
  const v = f.type === 'calc' ? f.value(form) : form[f.name] ?? '';
  const label = (
    <label>
      {f.label}
      {f.auto && <span className="auto"> ⚡ auto</span>}
      {f.required && ' *'}
    </label>
  );
  let input;
  const common = { value: v ?? '', readOnly: ro || f.auto, placeholder: f.placeholder, onChange: (e) => set(f.name, e.target.value) };
  switch (f.type) {
    case 'select':
      input = ro || f.auto ? <input {...common} value={toOpts(typeof f.options === 'function' ? f.options(form) : f.options).find((o) => String(o.value) === String(v))?.label ?? v ?? ''} /> : (
        <select value={v ?? ''} onChange={(e) => set(f.name, e.target.value)}>
          <option value="">{f.placeholder || '— select —'}</option>
          {toOpts(typeof f.options === 'function' ? f.options(form) : f.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case 'textarea': input = <textarea {...common} />; break;
    case 'date': input = <input type="date" {...common} />; break;
    case 'time': input = <input type="time" {...common} />; break;
    case 'number': case 'money': input = <input type="number" inputMode="decimal" step="any" min="0" {...common} />; break;
    case 'phone': input = <input type="tel" inputMode="numeric" maxLength={10} {...common} onChange={(e) => set(f.name, e.target.value.replace(/\D/g, '').slice(0, 10))} />; break;
    case 'calc': input = <input readOnly className={'calc' + (f.hl === 'cost' ? ' hl-cost' : f.hl === 'profit' ? (Number(v) < 0 ? ' hl-loss' : ' hl-profit') : '')} value={f.money === false ? v : inr(v)} />; break;
    case 'checkbox': input = <input type="checkbox" checked={!!form[f.name]} onChange={(e) => set(f.name, e.target.checked)} style={{ width: 'auto' }} />; break;
    case 'stock':
      input = <StockInput value={v} readOnly={ro || f.auto} onChange={(x) => set(f.name, x)} onLookup={onLookup} />;
      break;
    default: input = <input type="text" {...common} />;
  }
  return (
    <div className={'field' + (f.wide || f.type === 'textarea' ? ' wide' : '')}>
      {label}
      {input}
      {f.type === 'phone' && v ? <small className={String(v).length === 10 ? 'pos' : 'neg'}>{String(v).length}/10</small> : null}
      {f.hint && <small className="muted">{typeof f.hint === 'function' ? f.hint(form) : f.hint}</small>}
    </div>
  );
}

export function FieldGroups({ fields, form, set, onLookup }) {
  const groups = [];
  fields.forEach((f) => {
    if (f.section || !groups.length) groups.push({ title: f.section, fields: [] });
    groups[groups.length - 1].fields.push(f);
  });
  return groups.map((g, i) => (
    <div key={i}>
      {g.title && <div className="section-t">{g.title}</div>}
      <div className="fgrid">{g.fields.map((f) => <Field key={f.name || f.label} f={f} form={form} set={set} onLookup={onLookup} />)}</div>
    </div>
  ));
}

/** Modal that posts / puts to the API. `prepare(form)` can reshape the body before sending. */
export function FormModal({ title, fields, initial, endpoint, id, onClose, onSaved, prepare, onLookup, extra, saveLabel = 'Save', top }) {
  const [form, setForm] = useState(initial || {});
  const formRef = useRef(form);
  formRef.current = form;
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const save = async () => {
    setErr(''); setBusy(true);
    try {
      const body = prepare ? prepare(form) : form;
      const res = await api(id ? `${endpoint}/${id}` : endpoint, { method: id ? 'PUT' : 'POST', body });
      onSaved && onSaved(res);
      onClose();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const lookup = onLookup ? async (code) => {
    setErr('');
    try { const v = await api('vehicles/lookup', { query: { code } }); setForm(onLookup(v, formRef.current)); } catch (e) { setErr(e.message); }
  } : undefined;
  return (
    <Modal title={title} onClose={onClose} footer={<>
      {extra && extra(form)}
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : saveLabel}</button>
    </>}>
      <Err msg={err} />
      {top && top(form, setForm)}
      <FieldGroups fields={fields} form={form} set={set} onLookup={lookup} />
    </Modal>
  );
}
