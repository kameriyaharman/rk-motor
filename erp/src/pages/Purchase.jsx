import { useEffect, useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Err, Modal, Pill, useApp } from '../components/ui';
import { inr, num, dmy, today, toNum } from '../format';

const base = (f) => toNum(f.vehicle_price) + toNum(f.brokerage) + toNum(f.transport) + toNum(f.other_expenses);

export const PURCHASE_FIELDS = [
  { section: 'Vehicle', name: 'stock_code', label: 'Stock ID', auto: true, placeholder: 'auto on save' },
  { name: 'purchase_date', label: 'Purchase date', type: 'date', required: true },
  { name: 'vehicle_type', label: 'Vehicle type', type: 'select', options: 'vehicle_type', required: true },
  { name: 'brand', label: 'Make (brand)', type: 'select', required: true, options: (f) => (f.vehicle_type === 'Car' ? 'make_car' : 'make_2w') },
  { name: 'model', label: 'Model', required: true, placeholder: 'e.g. Unicorn 160 / Activa 6G' },
  { name: 'colour', label: 'Colour' },
  { name: 'reg_number', label: 'Reg number', placeholder: 'WB26AN5510' },
  { name: 'reg_year', label: 'Year of reg', type: 'number' },
  { name: 'reg_date', label: 'Registration date', type: 'date' },
  { name: 'engine_no', label: 'Engine number' },
  { name: 'chassis_no', label: 'Chassis number' },
  { name: 'owner_sl', label: 'Owner SL no (manual)', type: 'number' },
  { name: 'km_run', label: 'KM run', type: 'number' },
  { name: 'fuel', label: 'Fuel', type: 'select', options: 'fuel' },
  { name: 'status', label: 'Status', type: 'select', options: 'purchase_status', show: (f) => f.status !== 'Sold' },
  { section: 'Purchased from', name: 'source_from', label: 'Source from', type: 'select', options: 'source_from' },
  { name: 'seller_name', label: 'Name' },
  { name: 'seller_phone', label: 'Phone no', type: 'phone' },
  { name: 'unpaid_challan', label: 'Unpaid challan amount', type: 'money', hint: 'Not part of costing' },
  { section: 'Costing', name: 'vehicle_price', label: 'Vehicle price', type: 'money' },
  { name: 'brokerage', label: 'Brokerage', type: 'money' },
  { name: 'transport', label: 'Transport', type: 'money' },
  { name: 'repair_cost', label: 'Repair (from Repair tab)', type: 'calc', value: (f) => toNum(f.repair_cost) },
  { name: 'other_expenses', label: 'Other expenses', type: 'money' },
  { name: 'total_costing', label: 'Total purchase costing = calculated', type: 'calc', hl: 'cost', value: (f) => base(f) + toNum(f.repair_cost) },
  { section: 'Payment', name: 'paid_cash', label: 'Paid in cash', type: 'money' },
  { name: 'paid_account', label: 'Paid from account', type: 'money' },
  { name: 'account_id', label: 'Account', type: 'select', options: 'banks' },
  { name: 'paid_later', label: 'Paid later (due payments)', type: 'calc', show: (f) => toNum(f.paid_later) > 0, value: (f) => toNum(f.paid_later) },
  { name: 'due', label: 'Due payment = calculated', type: 'calc', value: (f) => base(f) - toNum(f.paid_cash) - toNum(f.paid_account) - toNum(f.paid_later) },
  { section: 'Documents', name: 'doc_owner', label: 'Owner document', type: 'select', options: 'yes_no' },
  { name: 'doc_rc', label: 'Registration certificate', type: 'select', options: 'yes_no' },
  { name: 'doc_tax', label: 'Tax / token', type: 'select', options: 'yes_no' },
  { name: 'insurance_validity', label: 'Insurance validity', type: 'date' },
  { name: 'noc', label: 'NOC', type: 'select', options: 'noc' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

/** Pay the seller's due later, or pay off (revoke) the unpaid challan — each payment reduces cash / bank. */
function PurchasePayments({ id, onClose, onChanged }) {
  const { meta } = useApp();
  const [v, setV] = useState(null);
  const [err, setErr] = useState('');
  const [pay, setPay] = useState({ kind: 'due', pay_date: today(), amount: '', account_id: '', note: '' });
  const cashId = meta.accounts.find((a) => a.type === 'cash')?.id || '';
  const load = () => api(`vehicles/${id}/payments`).then((r) => { setV(r); setPay((p) => ({ ...p, kind: r.purchase_due > 0 ? 'due' : 'challan', account_id: p.account_id || cashId })); }).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [id]);
  if (!v) return <Modal title="Payments" onClose={onClose}><Err msg={err} />Loading…</Modal>;
  // Only offer what is actually due; if the remembered choice is no longer due, use the other one.
  const kind = pay.kind === 'due' ? (v.purchase_due > 0 ? 'due' : 'challan') : (v.challan_due > 0 ? 'challan' : 'due');
  const left = kind === 'due' ? v.purchase_due : v.challan_due;
  const add = async () => {
    setErr('');
    try { await api(`vehicles/${id}/payments`, { method: 'POST', body: { ...pay, kind } }); setPay({ ...pay, amount: '', note: '' }); load(); onChanged(); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal title={`Due payment & challan · ${v.stock_code}`} onClose={onClose} footer={<button className="btn" onClick={onClose}>Close</button>}>
      <Err msg={err} />
      <div className="cards">
        <div className="card">
          <h4>{v.make_model} · {v.reg_number || '—'}</h4>
          <div className="kv"><span>Seller</span><span>{v.seller_name || '—'} {v.seller_phone ? '· ' + v.seller_phone : ''}</span></div>
          <div className="kv total"><span>Due to seller</span><span className={v.purchase_due > 0 ? 'neg' : 'pos'}>{inr(v.purchase_due)}</span></div>
          <div className="kv"><span>Unpaid challan (entered)</span><span>{inr(v.unpaid_challan)}</span></div>
          <div className="kv total"><span>Challan still unpaid</span><span className={v.challan_due > 0 ? 'neg' : 'pos'}>{inr(v.challan_due)}</span></div>
        </div>
        <div className="card">
          <h4>Payments made later</h4>
          {v.payments.length ? v.payments.map((p) => (
            <div className="kv" key={p.id}><span>{dmy(p.pay_date)} · {p.kind === 'due' ? 'Due paid' : Number(p.waived) ? 'Challan wiped off' : 'Challan paid'}{Number(p.waived) ? '' : ` · ${p.account_name}`}{p.note ? ` · ${p.note}` : ''}</span>
              <span>{inr(p.amount)} <button className="btn small ghost" onClick={async () => { if (confirm('Remove this payment?')) { await api(`vehicles/${id}/payments/${p.id}`, { method: 'DELETE' }); load(); onChanged(); } }}>✕</button></span></div>
          )) : <div className="muted">No later payments</div>}
        </div>
      </div>
      {(v.purchase_due > 0 || v.challan_due > 0) ? (
        <div className="fgrid" style={{ marginTop: 12 }}>
          <div className="field"><label>Payment for</label><select value={kind} onChange={(e) => setPay({ ...pay, kind: e.target.value })}>
            {v.purchase_due > 0 && <option value="due">Due payment to seller</option>}
            {v.challan_due > 0 && <option value="challan">Pay off unpaid challan</option>}
          </select></div>
          <div className="field"><label>Date</label><input type="date" value={pay.pay_date} onChange={(e) => setPay({ ...pay, pay_date: e.target.value })} /></div>
          <div className="field"><label>Amount (left {inr(left)})</label><input type="number" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></div>
          <div className="field"><label>Paid from</label><select value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: e.target.value })}><option value="">— select —</option>{kind === 'challan' && <option value="waive">Wipe off challan (no payment)</option>}{meta.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
          <div className="field"><label>Note</label><input value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></div>
          <div className="field"><label>&nbsp;</label><button className="btn primary" onClick={add}>{kind === 'challan' && pay.account_id === 'waive' ? 'Wipe off challan' : 'Record payment'}</button></div>
          {err && <div style={{ gridColumn: '1 / -1' }}><Err msg={err} /></div>}
        </div>
      ) : <div className="ok-msg" style={{ marginTop: 12 }}>Nothing due on this purchase.</div>}
    </Modal>
  );
}

const KEEP = PURCHASE_FIELDS.filter((f) => f.type !== 'calc' && f.name !== 'stock_code').map((f) => f.name);

export default function Purchase() {
  const [edit, setEdit] = useState(null);
  const [payFor, setPayFor] = useState(null);
  const [reload, setReload] = useState(0);
  const cols = [
    { key: 'stock_code', label: 'Stock ID', render: (v) => <b>{v.stock_code}</b> },
    { key: 'purchase_date', label: 'Purchase date', render: (v) => dmy(v.purchase_date) },
    { key: 'vehicle_type', label: 'Vehicle type' },
    { key: 'make_model', label: 'Make & model' },
    { key: 'colour', label: 'Colour' },
    { key: 'reg_number', label: 'Reg number' },
    { key: 'reg_year', label: 'Year of reg' },
    { key: 'owner_sl', label: 'Owner SL no' },
    { key: 'km_run', label: 'KM run', r: 1, render: (v) => num(v.km_run) },
    { key: 'engine_no', label: 'Engine no' },
    { key: 'chassis_no', label: 'Chassis no' },
    { key: 'source_from', label: 'Source from' },
    { key: 'seller_name', label: 'Name' },
    { key: 'seller_phone', label: 'Phone no' },
    { key: 'vehicle_price', label: 'Vehicle price', r: 1, render: (v) => inr(v.vehicle_price) },
    { key: 'unpaid_challan', label: 'Unpaid challan', r: 1, render: (v) => inr(v.unpaid_challan) },
    { key: 'challan_due', label: 'Challan still unpaid', r: 1, render: (v) => <span className={v.challan_due > 0 ? 'neg' : ''}>{inr(v.challan_due)}</span> },
    { key: 'brokerage', label: 'Brokerage', r: 1, render: (v) => inr(v.brokerage) },
    { key: 'transport', label: 'Transport', r: 1, render: (v) => inr(v.transport) },
    { key: 'repair_cost', label: 'Repair (auto)', r: 1, render: (v) => inr(v.repair_cost) },
    { key: 'other_expenses', label: 'Other expenses', r: 1, render: (v) => inr(v.other_expenses) },
    { key: 'total_costing', label: 'Total purchase costing', r: 1, render: (v) => <span className="hl hl-cost">{inr(v.total_costing)}</span> },
    { key: 'paid_cash', label: 'Paid in cash', r: 1, render: (v) => inr(v.paid_cash) },
    { key: 'paid_account', label: 'Paid from account', r: 1, render: (v) => inr(v.paid_account) },
    { key: 'account_name', label: 'Account' },
    { key: 'paid_later', label: 'Paid later', r: 1, render: (v) => inr(v.paid_later) },
    { key: 'purchase_due', label: 'Due payment', r: 1, render: (v) => <span className={v.purchase_due > 0 ? 'neg' : ''}>{inr(v.purchase_due)}</span> },
    { key: 'doc_owner', label: 'Owner document' },
    { key: 'doc_rc', label: 'Registration certificate' },
    { key: 'doc_tax', label: 'Tax / token' },
    { key: 'insurance_validity', label: 'Insurance validity', render: (v) => dmy(v.insurance_validity) },
    { key: 'noc', label: 'NOC' },
    { key: 'status', label: 'Status', render: (v) => <Pill v={v.status} /> },
    { key: 'pay', label: 'Due / challan', render: (v) => (v.purchase_due > 0 || v.challan_due > 0
      ? <button className="btn small" onClick={(e) => { e.stopPropagation(); setPayFor(v.id); }}>💳 Pay</button> : <span className="muted">clear</span>), excel: (v) => (v.purchase_due > 0 || v.challan_due > 0 ? 'Due' : 'Clear') },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="vehicles" columns={cols} frozen={1} reload={reload} exportName="purchase" dateRange="open" searchPlaceholder="Search stock ID, model, reg no, seller…"
        filters={[{ key: 'vehicle_type', label: 'Vehicle type', options: 'vehicle_type' }, { key: 'payment', label: 'Due payment', options: ['Due', 'Paid'] }, { key: 'challan', label: 'Challan', options: ['Unpaid challan', 'No challan due'] }]}
        boxes={(s) => <Boxes items={[
          { icon: '🛒', label: 'Total purchased', value: s.purchased ?? 0, sub: 'selected dates · this month if blank' },
          { icon: '💸', label: 'Total purchase expense', value: inr(s.total_expense), sub: 'vehicle purchase only' },
          { icon: '💵', label: 'Total cash expense', value: inr(s.cash_expense), sub: 'incl. due paid later' },
          { icon: '🏛', label: 'Total A/C expense', value: inr(s.account_expense), sub: 'incl. due paid later' },
          { icon: '⏳', label: 'Amount to be paid (due)', value: inr(s.due_all), sub: 'all purchases' },
          { icon: '🚨', label: 'Total unpaid challan', value: inr(s.unpaid_challan) },
        ]} />}
        addLabel="Add New Purchase"
        onAdd={() => setEdit({ purchase_date: today(), vehicle_type: 'Bike', fuel: 'Petrol', status: 'In repair', doc_owner: 'No', doc_rc: 'No', doc_tax: 'No', repair_cost: 0 })}
        onRowClick={setEdit} noteTitle={(v) => v.stock_code}
        onNoteEdit={(v, note) => api(`vehicles/${v.id}`, { method: 'PUT', body: { note } })} />
      {edit && <FormModal title={edit.id ? `Edit purchase · ${edit.stock_code}` : 'Add new purchase'} endpoint="vehicles" id={edit.id} fields={PURCHASE_FIELDS} initial={edit}
        prepare={(f) => Object.fromEntries(KEEP.filter((k) => k in f && !(k === 'status' && f.status === 'Sold')).map((k) => [k, f[k]]))}
        extra={() => edit.id ? <button className="btn" onClick={() => { setPayFor(edit.id); setEdit(null); }}>💳 Due payment / challan</button> : null}
        onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel="Save purchase" />}
      {payFor && <PurchasePayments id={payFor} onClose={() => setPayFor(null)} onChanged={() => setReload((x) => x + 1)} />}
    </>
  );
}
