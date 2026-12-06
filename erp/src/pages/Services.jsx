import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Pill, useApp } from '../components/ui';
import { inr, dmy, today, toNum, profitCls } from '../format';

// Shared vehicle block: BK Motors stock (auto from sale) or Outside vehicle (manual).
const out = (f) => !!f.outside;
const VEHICLE_FIELDS = (customerLabel) => [
  { section: 'Vehicle', name: 'stock_code', label: 'Stock ID', type: 'stock', show: (f) => !out(f) },
  { name: 'sale_date', label: 'Sale date', auto: true, show: (f) => !out(f) },
  { name: 'vehicle_type', label: 'Vehicle type', auto: true, show: (f) => !out(f) },
  { name: 'model', label: 'Model', auto: true, show: (f) => !out(f) },
  { name: 'reg_no', label: 'Reg no', auto: true, show: (f) => !out(f) },
  { name: 'reg_year', label: 'Reg year', auto: true, show: (f) => !out(f) },
  { name: 'owner_sl', label: 'Owner SL no', auto: true, show: (f) => !out(f) },
  { name: 'customer', label: customerLabel, auto: true, show: (f) => !out(f) },
  { name: 'address', label: 'Address', auto: true, show: (f) => !out(f) },
  { name: 'phone', label: 'Phone no', auto: true, show: (f) => !out(f) },
  { name: 'entry_date', label: 'Date', type: 'date', show: out },
  { name: 'o_vehicle_type', label: 'Vehicle type', type: 'select', options: 'vehicle_type', show: out },
  { name: 'o_model', label: 'Model', show: out },
  { name: 'o_reg_no', label: 'Reg no', show: out },
  { name: 'o_reg_year', label: 'Reg year', type: 'number', show: out },
  { name: 'o_owner_sl', label: 'Owner SL no', type: 'number', show: out },
  { name: 'o_customer', label: customerLabel, show: out },
  { name: 'o_address', label: 'Address', show: out },
  { name: 'o_phone', label: 'Phone no', type: 'phone', show: out },
];

const VEH_COLS = (customerLabel) => [
  { key: 'stock_code', label: 'Stock ID', render: (r) => (r.is_outside ? <span className="pill">Outside</span> : <b>{r.stock_code}</b>) },
  { key: 'sale_date', label: 'Sale date', render: (r) => dmy(r.sale_date) },
  { key: 'vehicle_type', label: 'Vehicle type' },
  { key: 'model', label: 'Model' },
  { key: 'reg_no', label: 'Reg no' },
  { key: 'reg_year', label: 'Reg year' },
  { key: 'owner_sl', label: 'Owner SL no' },
  { key: 'customer', label: customerLabel },
  { key: 'address', label: 'Address' },
  { key: 'phone', label: 'Phone no' },
];

function lookupFill(kind) {
  return (v, f) => {
    if (!v.sale) throw new Error(`${v.stock_code} is not sold yet — enter the sale first, or choose Outside vehicle`);
    const s = v.sale;
    const next = { ...f, stock_code: v.stock_code, sale_date: dmy(s.sale_date), vehicle_type: v.vehicle_type, model: v.make_model, reg_no: v.reg_number,
      reg_year: v.reg_year, owner_sl: v.owner_sl, customer: s.customer_name, address: s.address, phone: s.phone };
    if (kind === 'finance') {
      const recv = toNum(s.vehicle_price) + toNum(s.nt_amount) + toNum(s.insurance_amount) + toNum(s.others) - toNum(s.discount);
      next.financed_amount = s.finance_partner_id ? recv - toNum(s.down_payment) : 0;
      next.finance_partner_id = s.finance_partner_id;
    }
    if (kind === 'nt' && toNum(s.nt_amount) > 0) next.billing_amount = s.nt_amount;
    if (kind === 'insurance' && toNum(s.insurance_amount) > 0) next.billing_amount = s.insurance_amount;
    return next;
  };
}

const VEH_KEYS = ['entry_date', 'o_vehicle_type', 'o_model', 'o_reg_no', 'o_reg_year', 'o_owner_sl', 'o_customer', 'o_address', 'o_phone'];
const pick = (f, keys) => {
  const b = Object.fromEntries(keys.filter((k) => k in f).map((k) => [k, f[k]]));
  if (f.outside) { b.outside = true; VEH_KEYS.forEach((k) => { if (k in f) b[k] = f[k]; }); }
  else if (!f.id || f.stock_code !== f._orig_stock) b.stock_code = f.stock_code;
  return b;
};

function ModeSwitch({ form, setForm, disabled }) {
  return (
    <div className="radio-row">
      <label><input type="radio" disabled={disabled} checked={!form.outside} onChange={() => setForm({ ...form, outside: false })} /> BK Motors stock (stock ID)</label>
      <label><input type="radio" disabled={disabled} checked={!!form.outside} onChange={() => setForm({ ...form, outside: true, entry_date: form.entry_date || today() })} /> Outside vehicle (manual)</label>
    </div>
  );
}

function ServicePage({ endpoint, kind, customerLabel, title, fields, keys, cols, filters, boxes, exportName, addLabel }) {
  const { user } = useApp();
  const admin = user.role === 'admin'; // staff: view only, no profit
  const [edit, setEdit] = useState(null);
  const [reload, setReload] = useState(0);
  const open = (r) => setEdit({ ...r, outside: r.is_outside, _orig_stock: r.stock_code, sale_date: dmy(r.sale_date) });
  return (
    <>
      <ListPage endpoint={endpoint} columns={[...VEH_COLS(customerLabel), ...cols].filter((c) => admin || c.key !== 'profit')} reload={reload} exportName={exportName} filters={filters}
        boxes={boxes}
        searchPlaceholder="Search stock ID, customer, reg no…" addLabel={addLabel} onAdd={admin ? () => setEdit({ outside: false }) : undefined} onRowClick={admin ? open : undefined}
        noteTitle={(r) => r.stock_code} onNoteEdit={admin ? (r, note) => api(`${endpoint}/${r.id}`, { method: 'PUT', body: { note } })
          : endpoint === 'name-transfers' ? (r, note) => api(`my-notes/name_transfer/${r.id}`, { method: 'PUT', body: { note } }) : undefined} />
      {edit && <FormModal title={(edit.id ? 'Edit ' : 'Add new ') + title} endpoint={endpoint} id={edit.id} initial={edit}
        fields={[...VEHICLE_FIELDS(customerLabel), ...fields]} onLookup={lookupFill(kind)}
        top={(f, setF) => <ModeSwitch form={f} setForm={setF} disabled={!!edit.id && !edit.is_outside} />}
        prepare={(f) => pick(f, keys)} onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel={'Save ' + title.toLowerCase()} />}
    </>
  );
}

export function Finance() {
  return <ServicePage endpoint="finances" kind="finance" title="Finance" customerLabel="Sold to" exportName="finance" addLabel="Add New Finance"
    keys={['finance_partner_id', 'financed_amount', 'disbursement_amount', 'status', 'disbursement_date', 'account_id', 'note']}
    fields={[
      { section: 'Finance', name: 'finance_partner_id', label: 'Financed with', type: 'select', options: 'partners', readonly: (f) => !f.outside },
      { name: 'financed_amount', label: 'Financed amount', type: 'money', readonly: (f) => !f.outside, hint: (f) => (f.outside ? '' : 'From the sale') },
      { name: 'disbursement_amount', label: 'Disbursement amount', type: 'money' },
      { name: 'profit', label: 'Finance profit = calculated', type: 'calc', hl: 'profit', value: (f) => (f.status === 'Completed' ? toNum(f.disbursement_amount) - toNum(f.financed_amount) : 0), hint: 'Counted once disbursement is Completed' },
      { name: 'status', label: 'Disbursement status', type: 'select', options: 'disbursement_status' },
      { name: 'disbursement_date', label: 'Disbursement date', type: 'date' },
      { name: 'account_id', label: 'Disbursed to bank', type: 'select', options: 'banks' },
      { name: 'note', label: 'Note', type: 'textarea' },
    ]}
    cols={[
      { key: 'finance_partner', label: 'Financed with' },
      { key: 'financed_amount', label: 'Financed amount', r: 1, render: (r) => inr(r.financed_amount) },
      { key: 'disbursement_amount', label: 'Disbursement amount', r: 1, render: (r) => inr(r.disbursement_amount) },
      { key: 'profit', label: 'Finance profit', r: 1, render: (r) => (r.status === 'Completed' ? <span className={profitCls(r.profit)}>{inr(r.profit)}</span> : <span className="muted">after disbursement</span>) },
      { key: 'status', label: 'Disbursement status', render: (r) => <Pill v={r.status} /> },
      { key: 'disbursement_date', label: 'Disbursement date', render: (r) => dmy(r.disbursement_date) },
      { key: 'account_name', label: 'Disbursed to bank' },
      { key: 'note', label: 'Note' },
    ]}
    filters={[{ key: 'finance_partner_id', label: 'Financed with', options: 'partners' }, { key: 'account_id', label: 'Disbursed to bank', options: 'banks' }, { key: 'status', label: 'Status', options: 'disbursement_status' }]}
    boxes={(s) => <Boxes items={[
      { icon: '🏦', label: 'This month financed', value: s.month_count ?? 0 },
      { icon: '💳', label: 'This month total financed amount', value: inr(s.month_financed) },
      { icon: '📈', label: 'This month finance profit', value: inr(s.month_profit) },
      { icon: '⏳', label: 'Total disbursement pending', value: inr(s.pending), sub: 'all pending' },
    ]} />} />;
}

const billingField = { name: 'billing_amount', label: 'Billing amount', type: 'money', readonly: (f) => !f.outside, hint: (f) => (f.outside ? 'Collected from the customer' : 'From the sale — change it in the sale') };
const billingAccount = { name: 'billing_received_account_id', label: 'Billing received in', type: 'select', options: 'accounts', show: out };

export function NameTransfer() {
  return <ServicePage endpoint="name-transfers" kind="nt" title="Name transfer" customerLabel="Purchaser" exportName="name_transfer" addLabel="Add New Name Transfer"
    keys={['job_assigned', 'job_to_do', 'hpt_with', 'hpa_with', 'to_status', 'billing_amount', 'billing_received_account_id', 'agent_payment', 'payment_status', 'paid_from_account_id', 'note']}
    fields={[
      { section: 'Transfer job', name: 'job_assigned', label: 'Job assigned to (manual)' },
      { name: 'job_to_do', label: 'Job to do', type: 'select', options: 'nt_job' },
      { name: 'hpt_with', label: 'HPT with (manual)' },
      { name: 'hpa_with', label: 'HPA with', type: 'select', options: ['IDFC First', 'Shriram Finance', 'Bike Bazar'] },
      { name: 'to_status', label: 'TO status', type: 'select', options: 'nt_status' },
      { section: 'Payment', ...billingField }, billingAccount,
      { name: 'agent_payment', label: 'Agent payment amount', type: 'money' },
      { name: 'payment_status', label: 'Payment status', type: 'select', options: 'nt_payment_status' },
      { name: 'paid_from_account_id', label: 'Paid from', type: 'select', options: 'accounts' },
      { name: 'profit', label: 'Profit amount = calculated', type: 'calc', hl: 'profit', value: (f) => toNum(f.billing_amount) - toNum(f.agent_payment) },
      { name: 'note', label: 'Note', type: 'textarea' },
    ]}
    cols={[
      { key: 'job_assigned', label: 'Job assigned to' },
      { key: 'job_to_do', label: 'Job to do' },
      { key: 'hpt_with', label: 'HPT with' },
      { key: 'hpa_with', label: 'HPA with' },
      { key: 'to_status', label: 'TO status', render: (r) => <Pill v={r.to_status} /> },
      { key: 'billing_amount', label: 'Billing amount', r: 1, render: (r) => inr(r.billing_amount) },
      { key: 'agent_payment', label: 'Agent payment amount', r: 1, render: (r) => inr(r.agent_payment) },
      { key: 'payment_status', label: 'Payment status', render: (r) => <Pill v={r.payment_status} /> },
      { key: 'paid_from_name', label: 'Paid from' },
      { key: 'profit', label: 'Profit amount', r: 1, render: (r) => <span className={profitCls(r.profit)}>{inr(r.profit)}</span> },
      { key: 'note', label: 'Note' },
    ]}
    filters={[{ key: 'to_status', label: 'TO status', options: 'nt_status' }, { key: 'payment_status', label: 'Payment status', options: 'nt_payment_status' }]}
    boxes={(s) => <Boxes items={[
      { icon: '🔁', label: 'This month name transfer', value: s.month_count ?? 0 },
      s.month_profit !== undefined && { icon: '📈', label: 'This month name transfer profit', value: inr(s.month_profit) },
      { icon: '⏳', label: 'Total name transfer pending', value: s.pending ?? 0, sub: 'all entries, not only this month' },
    ]} />} />;
}

export function Insurance() {
  return <ServicePage endpoint="insurances" kind="insurance" title="Insurance" customerLabel="Insurer name" exportName="insurance" addLabel="Add New Insurance"
    keys={['insurance_type', 'hpa_with', 'agent', 'status', 'billing_amount', 'billing_received_account_id', 'agent_payment', 'paid_from_account_id', 'payment_status', 'note']}
    fields={[
      { section: 'Insurance', name: 'insurance_type', label: 'Insurance type', type: 'select', options: 'insurance_type' },
      { name: 'hpa_with', label: 'HPA endorsement with', type: 'select', options: ['IDFC First', 'Shriram Finance', 'Bike Bazar'] },
      { name: 'agent', label: 'Insurance agent' },
      { name: 'status', label: 'Status', type: 'select', options: 'insurance_status' },
      billingField, billingAccount,
      { name: 'agent_payment', label: 'Agent payment', type: 'money' },
      { name: 'paid_from_account_id', label: 'Paid from', type: 'select', options: 'accounts' },
      { name: 'payment_status', label: 'Payment status', type: 'select', options: 'insurance_payment_status' },
      { name: 'profit', label: 'Profit amount = calculated', type: 'calc', hl: 'profit', value: (f) => toNum(f.billing_amount) - toNum(f.agent_payment) },
      { name: 'note', label: 'Note', type: 'textarea' },
    ]}
    cols={[
      { key: 'insurance_type', label: 'Insurance type' },
      { key: 'hpa_with', label: 'HPA endorsement with' },
      { key: 'agent', label: 'Insurance agent' },
      { key: 'status', label: 'Status', render: (r) => <Pill v={r.status} /> },
      { key: 'billing_amount', label: 'Billing amount', r: 1, render: (r) => inr(r.billing_amount) },
      { key: 'agent_payment', label: 'Agent payment', r: 1, render: (r) => inr(r.agent_payment) },
      { key: 'paid_from_name', label: 'Paid from' },
      { key: 'payment_status', label: 'Payment status', render: (r) => <Pill v={r.payment_status} /> },
      { key: 'profit', label: 'Profit amount', r: 1, render: (r) => <span className={profitCls(r.profit)}>{inr(r.profit)}</span> },
      { key: 'note', label: 'Note' },
    ]}
    filters={[{ key: 'status', label: 'Status', options: 'insurance_status' }, { key: 'payment_status', label: 'Payment status', options: 'insurance_payment_status' }]}
    boxes={(s) => <Boxes items={[
      { icon: '🛡', label: 'Current month total insurance done', value: s.month_count ?? 0, sub: 'no. of insurance' },
      { icon: '📈', label: 'Current month insurance profit', value: inr(s.month_profit) },
      { icon: '⏳', label: 'Insurance pending', value: s.pending ?? 0, sub: 'all entries' },
    ]} />} />;
}
