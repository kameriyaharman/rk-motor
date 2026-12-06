import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Modal, Err, useApp } from '../components/ui';
import { inr, num, dmy, today, toNum, bkEmi, profitCls } from '../format';

const recv = (f) => toNum(f.vehicle_price) + toNum(f.nt_amount) + toNum(f.insurance_amount) + toNum(f.others) - toNum(f.discount);
const isFin = (f) => f.finance_partner_id && f.finance_partner_id !== 'cash';

function fields(modes, editing, emiCfg, admin = true) {
  const sug = (f) => bkEmi(recv(f) - toNum(f.down_payment), f.tenure, emiCfg);
  return [
    { section: 'Vehicle — type stock ID, rest fills automatically', name: 'stock_code', label: 'Stock ID', type: editing ? 'text' : 'stock', readonly: editing, required: true },
    { name: 'invoice_no', label: 'Invoice no', placeholder: 'auto (SI/26/001)', hint: 'Leave empty for the next number' },
    { name: 'sale_date', label: 'Sale date', type: 'date' },
    { name: 'vehicle_type', label: 'Vehicle type', auto: true },
    { name: 'make_model', label: 'Make & model', auto: true },
    { name: 'colour', label: 'Colour', auto: true },
    { name: 'reg_number', label: 'Reg no', auto: true },
    { name: 'reg_year', label: 'Reg year', auto: true },
    { name: 'owner_sl', label: 'Owner SL no', auto: true },
    { name: 'km_run', label: 'KM run', auto: true },
    { name: 'odo_at_sale', label: 'ODO at delivery', type: 'number' },
    { name: 'tag_min', label: 'Tag / minimum price', auto: true },
    { name: 'total_costing', label: 'Total purchase costing', type: 'calc', hl: 'cost', show: () => admin, value: (f) => toNum(f.total_costing) },
    { section: 'Customer', name: 'customer_name', label: 'Sold to', required: true },
    { name: 'address', label: 'Address' },
    { name: 'phone', label: 'Phone no', type: 'phone', required: true },
    { section: 'Amount', name: 'vehicle_price', label: 'Vehicle price', type: 'money', required: true },
    { name: 'nt_amount', label: 'Name transfer', type: 'money' },
    { name: 'insurance_amount', label: 'Insurance', type: 'money' },
    { name: 'others', label: 'Others', type: 'money' },
    { name: 'discount', label: 'Discount / round off', type: 'money' },
    { name: 'receivable', label: 'Total receivable = calculated', type: 'calc', value: recv },
    { section: 'Selling mode & payment', name: 'finance_partner_id', label: 'Selling mode', type: 'select', options: modes },
    { name: 'down_payment', label: 'Down payment', type: 'money', show: isFin },
    { name: 'financed', label: 'Financed amount = calculated', type: 'calc', show: isFin, value: (f) => recv(f) - toNum(f.down_payment) },
    { name: 'tenure', label: 'Tenure (months)', type: 'number', show: isFin },
    { name: 'emi_bk', label: 'EMI by BK method = calculated', type: 'calc', show: (f) => isFin(f) && toNum(f.tenure) > 0, value: (f) => sug(f).emi,
      hint: (f) => { const r = sug(f); return `Loan + ${emiCfg?.processing ?? 6}% processing + ₹${emiCfg?.insurance ?? 1200} insurance = ${inr(r.financed)}; + ${emiCfg?.rate ?? 14}% yearly flat interest ${inr(r.interest)} = ${inr(r.total)}`; } },
    { name: 'emi', label: 'EMI (as per lender)', type: 'money', show: isFin, hint: 'Leave empty to use the BK method EMI' },
    { name: 'loan_agreement_no', label: 'Loan agreement no', show: isFin },
    { name: 'recv_cash', label: 'Received in cash', type: 'money' },
    { name: 'recv_upi', label: 'Received in UPI', type: 'money' },
    { name: 'upi_account_id', label: 'UPI went to', type: 'select', options: 'banks', show: (f) => toNum(f.recv_upi) > 0 },
    { name: 'recv_account', label: 'Received in A/C', type: 'money' },
    { name: 'account_id', label: 'Account', type: 'select', options: 'banks', show: (f) => toNum(f.recv_account) > 0 },
    { name: 'due', label: 'Payment due = calculated', type: 'calc', value: (f) => (isFin(f) ? toNum(f.down_payment) : recv(f)) - toNum(f.recv_cash) - toNum(f.recv_upi) - toNum(f.recv_account) - toNum(f.collected_later) },
    { name: 'next_payment_date', label: 'Next payment date', type: 'date' },
    { name: 'profit', label: 'Vehicle sell profit = calculated', type: 'calc', hl: 'profit', show: () => admin, value: (f) => toNum(f.vehicle_price) + toNum(f.others) - toNum(f.discount) - toNum(f.total_costing), hint: 'Price + others − discount − costing (NT & insurance profit counted in their tabs)' },
    { section: 'Documents handed over (delivery note)', name: 'h_rc', label: 'RC', type: 'select', options: ['OG', 'Copy'], placeholder: 'Not given' },
    { name: 'h_insurance', label: 'Insurance policy bond', type: 'checkbox' },
    { name: 'h_tax', label: 'Tax receipt', type: 'checkbox' },
    { name: 'h_puc', label: 'PUC certificate', type: 'checkbox' },
    { name: 'h_key', label: 'Key', type: 'checkbox' },
    { name: 'h_invoice', label: 'Invoice', type: 'checkbox' },
    { name: 'note', label: 'Note', type: 'textarea' },
  ];
}

const fillVehicle = (v, f) => {
  if (v.sale_id) throw new Error(`${v.stock_code} is already sold`);
  return {
    ...f, stock_code: v.stock_code, vehicle_type: v.vehicle_type, make_model: v.make_model, colour: v.colour, reg_number: v.reg_number, reg_year: v.reg_year,
    owner_sl: v.owner_sl, km_run: num(v.km_run), odo_at_sale: f.odo_at_sale || v.km_run, total_costing: v.total_costing,
    tag_min: `${inr(v.tag_price)} / ${inr(v.min_price)}`, vehicle_price: f.vehicle_price || v.tag_price || '',
  };
};

const SALE_KEYS = ['sale_date', 'invoice_no', 'customer_name', 'address', 'phone', 'vehicle_price', 'nt_amount', 'insurance_amount', 'others', 'discount', 'odo_at_sale', 'down_payment', 'emi', 'tenure',
  'recv_cash', 'recv_upi', 'upi_account_id', 'recv_account', 'account_id', 'next_payment_date', 'loan_agreement_no', 'note', 'lead_id'];

function prepare(f, emiCfg) {
  const b = Object.fromEntries(SALE_KEYS.filter((k) => k in f).map((k) => [k, f[k]]));
  b.stock_code = f.stock_code;
  b.finance_partner_id = isFin(f) ? f.finance_partner_id : null;
  if (!isFin(f)) { b.down_payment = 0; b.emi = null; b.tenure = null; b.loan_agreement_no = null; }
  else if (!toNum(f.emi) && toNum(f.tenure) > 0) b.emi = bkEmi(recv(f) - toNum(f.down_payment), f.tenure, emiCfg).emi;
  if (!(toNum(f.recv_upi) > 0)) b.upi_account_id = null;
  if (!(toNum(f.recv_account) > 0)) b.account_id = null;
  b.handover = { rc: f.h_rc || null, insurance: !!f.h_insurance, tax: !!f.h_tax, puc: !!f.h_puc, key: !!f.h_key, invoice: !!f.h_invoice };
  return b;
}

function SaleDetail({ id, onClose, onEdit, onChanged }) {
  const nav = useNavigate();
  const { meta, user } = useApp();
  const admin = user.role === 'admin';
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [pay, setPay] = useState({ pay_date: today(), amount: '', account_id: '', next_payment_date: '' });
  const load = () => api(`sales/${id}`).then(setS).catch((e) => setErr(e.message));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [id]);
  if (!s) return <Modal title="Sale" onClose={onClose}><Err msg={err} />Loading…</Modal>;
  const addPay = async () => {
    setErr('');
    try { await api(`sales/${id}/payments`, { method: 'POST', body: pay }); setPay({ ...pay, amount: '' }); load(); onChanged(); } catch (e) { setErr(e.message); }
  };
  const del = async () => {
    if (!confirm(`Delete sale of ${s.stock_code}? The vehicle goes back to stock as "Ready to sell".`)) return;
    try { await api(`sales/${id}`, { method: 'DELETE' }); onChanged(); onClose(); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal title={`Sale · ${s.stock_code} · Invoice ${s.invoice_no}`} onClose={onClose} footer={<>
      {admin && <button className="btn danger" onClick={del}>Delete sale</button>}
      <button className="btn" onClick={() => nav(`/print/${id}`)}>🖨 Invoice & delivery note</button>
      {admin && <button className="btn primary" onClick={() => onEdit(s)}>Edit sale</button>}
    </>}>
      <Err msg={err} />
      <div className="cards">
        <div className="card">
          <h4>{s.make_model} · {s.reg_number}</h4>
          <div className="kv"><span>Customer</span><span>{s.customer_name} · {s.phone}</span></div>
          <div className="kv"><span>Selling mode</span><span>{s.selling_mode}</span></div>
          <div className="kv"><span>Total receivable</span><b>{inr(s.total_receivable)}</b></div>
          {s.is_finance && <div className="kv"><span>Down payment / financed</span><span>{inr(s.down_payment)} / {inr(s.financed_amount)}</span></div>}
          <div className="kv"><span>Received so far</span><span>{inr(s.total_received)}</span></div>
          <div className="kv total"><span>Payment due</span><span className={s.payment_due > 0 ? 'neg' : 'pos'}>{inr(s.payment_due)}</span></div>
          {admin && <div className="kv"><span>Vehicle sell profit</span><span className={profitCls(s.profit)}>{inr(s.profit)}</span></div>}
        </div>
        <div className="card">
          <h4>Balance payments</h4>
          {s.payments.length ? s.payments.map((p) => (
            <div className="kv" key={p.id}><span>{dmy(p.pay_date)} · {p.account_name}</span>
              <span>{inr(p.amount)} {admin && <button className="btn small ghost" onClick={async () => { if (confirm('Remove this payment?')) { await api(`sales/${id}/payments/${p.id}`, { method: 'DELETE' }); load(); onChanged(); } }}>✕</button>}</span></div>
          )) : <div className="muted">No later payments</div>}
          {s.payment_due > 0 && (
            <div className="fgrid" style={{ marginTop: 10 }}>
              <div className="field"><label>Date</label><input type="date" value={pay.pay_date} onChange={(e) => setPay({ ...pay, pay_date: e.target.value })} /></div>
              <div className="field"><label>Amount (due {inr(s.payment_due)})</label><input type="number" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></div>
              <div className="field"><label>Received in</label><select value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: e.target.value })}><option value="">— select —</option>{meta.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></div>
              <div className="field"><label>Next payment date</label><input type="date" value={pay.next_payment_date} onChange={(e) => setPay({ ...pay, next_payment_date: e.target.value })} /></div>
              <div className="field"><label>&nbsp;</label><button className="btn primary" onClick={addPay}>Record payment</button></div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default function Sales() {
  const { meta, user } = useApp();
  const admin = user.role === 'admin';
  const nav = useNavigate();
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);
  const [reload, setReload] = useState(0);
  const r = () => setReload((x) => x + 1);
  const modes = [{ value: 'cash', label: 'Cash' }, ...meta.finance_partners.map((p) => ({ value: p.id, label: p.name + ' Finance' }))];
  const cols = [
    { key: 'stock_code', label: 'Stock ID', render: (s) => <b>{s.stock_code}</b> },
    { key: 'invoice_no', label: 'Invoice' },
    { key: 'sale_date', label: 'Sale date', render: (s) => dmy(s.sale_date) },
    { key: 'vehicle_type', label: 'Vehicle type' },
    { key: 'make_model', label: 'Make & model' },
    { key: 'colour', label: 'Colour' },
    { key: 'reg_number', label: 'Reg no' },
    { key: 'reg_year', label: 'Reg year' },
    { key: 'owner_sl', label: 'Owner SL no' },
    { key: 'km_run', label: 'KM run', r: 1, render: (s) => num(s.km_run) },
    { key: 'customer_name', label: 'Sold to' },
    { key: 'address', label: 'Address' },
    { key: 'phone', label: 'Phone no' },
    { key: 'vehicle_price', label: 'Vehicle price', r: 1, render: (s) => inr(s.vehicle_price) },
    { key: 'nt_amount', label: 'Name transfer', r: 1, render: (s) => inr(s.nt_amount) },
    { key: 'insurance_amount', label: 'Insurance', r: 1, render: (s) => inr(s.insurance_amount) },
    { key: 'others', label: 'Others', r: 1, render: (s) => inr(s.others) },
    { key: 'discount', label: 'Discount', r: 1, render: (s) => inr(s.discount) },
    { key: 'total_receivable', label: 'Total receivable', r: 1, render: (s) => <b>{inr(s.total_receivable)}</b> },
    { key: 'selling_mode', label: 'Selling mode' },
    { key: 'down_payment', label: 'Down payment', r: 1, render: (s) => (s.is_finance ? inr(s.down_payment) : '—') },
    { key: 'financed_amount', label: 'Financed amount', r: 1, render: (s) => (s.is_finance ? inr(s.financed_amount) : '—') },
    { key: 'emi', label: 'EMI', r: 1, render: (s) => inr(s.emi) },
    { key: 'tenure', label: 'Tenure (months)' },
    { key: 'recv_cash', label: 'Received in cash', r: 1, render: (s) => inr(s.recv_cash) },
    { key: 'recv_upi', label: 'Received in UPI', r: 1, render: (s) => inr(s.recv_upi) },
    { key: 'recv_account', label: 'Received in A/C', r: 1, render: (s) => inr(s.recv_account) },
    { key: 'collected_later', label: 'Collected later', r: 1, render: (s) => inr(s.collected_later) },
    { key: 'payment_due', label: 'Payment due', r: 1, render: (s) => <span className={s.payment_due > 0 ? 'neg' : ''}>{inr(s.payment_due)}</span> },
    { key: 'next_payment_date', label: 'Next payment date', render: (s) => dmy(s.next_payment_date) },
    { key: 'total_costing', label: 'Total purchase costing', r: 1, render: (s) => <span className="hl hl-cost">{inr(s.total_costing)}</span> },
    { key: 'profit', label: 'Vehicle sell profit', r: 1, render: (s) => <span className={profitCls(s.profit)}>{inr(s.profit)}</span> },
    { key: 'print', label: 'Print', render: (x) => <button className="btn small" title="Invoice & delivery note" onClick={(e) => { e.stopPropagation(); nav(`/print/${x.id}`); }}>🖨 Invoice</button>, excel: () => '' },
    { key: 'note', label: 'Note' },
  ].filter((c) => admin || !['total_costing', 'profit'].includes(c.key));
  const openEdit = (s) => {
    const h = s.handover || {};
    setView(null);
    setEdit({ ...s, finance_partner_id: s.finance_partner_id || 'cash', tag_min: '', h_rc: h.rc || '', h_insurance: h.insurance, h_tax: h.tax, h_puc: h.puc, h_key: h.key, h_invoice: h.invoice });
  };
  return (
    <>
      <ListPage endpoint="sales" columns={cols} frozen={1} reload={reload} exportName="sales" searchPlaceholder="Search stock ID, customer, phone, invoice…"
        filters={[{ key: 'vehicle_type', label: 'Vehicle type', options: 'vehicle_type' }, { key: 'selling_mode', label: 'Selling mode', options: [{ value: 'Cash', label: 'Cash' }, ...meta.finance_partners.map((p) => ({ value: p.id, label: p.name }))] },
          { key: 'payment_status', label: 'Payment status', options: [{ value: 'Due', label: 'Due' }, { value: 'Clear', label: 'Clear' }] }]}
        boxes={(s) => <Boxes items={[
          { icon: '🏷', label: 'This month total sale', value: s.month_total ?? 0 },
          { icon: '💵', label: 'This month sale in cash', value: s.month_cash ?? 0 },
          { icon: '🏦', label: 'This month sale in finance', value: s.month_finance ?? 0 },
          { icon: '⏳', label: 'Amount to collect', value: inr(s.to_collect), sub: 'from payment due column' },
        ]} />}
        addLabel="Add New Sale" onAdd={() => setEdit({ sale_date: today(), finance_partner_id: 'cash', h_key: true, h_invoice: true })}
        onRowClick={(s) => setView(s.id)} noteTitle={(s) => s.stock_code}
        onNoteEdit={(s, note) => (admin ? api(`sales/${s.id}`, { method: 'PUT', body: { note } }) : api(`my-notes/sale/${s.id}`, { method: 'PUT', body: { note } }))} />
      {edit && <FormModal title={edit.id ? `Edit sale · ${edit.stock_code}` : 'Add new sale'} endpoint="sales" id={edit.id} fields={fields(modes, !!edit.id, meta.emi, admin)} initial={edit}
        onLookup={fillVehicle} prepare={(f) => prepare(f, meta.emi)} onClose={() => setEdit(null)} onSaved={(s) => { r(); setView(s.id); }} saveLabel="Save sale" />}
      {view && <SaleDetail id={view} onClose={() => setView(null)} onEdit={openEdit} onChanged={r} />}
    </>
  );
}
