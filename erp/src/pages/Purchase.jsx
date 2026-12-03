import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Pill } from '../components/ui';
import { inr, num, dmy, today, toNum } from '../format';

const base = (f) => toNum(f.vehicle_price) + toNum(f.brokerage) + toNum(f.transport) + toNum(f.other_expenses);

export const PURCHASE_FIELDS = [
  { section: 'Vehicle', name: 'stock_code', label: 'Stock ID', auto: true, placeholder: 'auto on save' },
  { name: 'purchase_date', label: 'Purchase date', type: 'date', required: true },
  { name: 'vehicle_type', label: 'Vehicle type', type: 'select', options: 'vehicle_type', required: true },
  { name: 'make_model', label: 'Make & model', required: true, placeholder: 'Honda Unicorn 160' },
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
  { name: 'total_costing', label: 'Total purchase costing = calculated', type: 'calc', value: (f) => base(f) + toNum(f.repair_cost) },
  { section: 'Payment', name: 'paid_cash', label: 'Paid in cash', type: 'money' },
  { name: 'paid_account', label: 'Paid from account', type: 'money' },
  { name: 'account_id', label: 'Account', type: 'select', options: 'banks' },
  { name: 'due', label: 'Due payment = calculated', type: 'calc', value: (f) => base(f) - toNum(f.paid_cash) - toNum(f.paid_account) },
  { section: 'Documents', name: 'doc_owner', label: 'Owner document', type: 'select', options: 'yes_no' },
  { name: 'doc_rc', label: 'Registration certificate', type: 'select', options: 'yes_no' },
  { name: 'doc_tax', label: 'Tax / token', type: 'select', options: 'yes_no' },
  { name: 'insurance_validity', label: 'Insurance validity', type: 'date' },
  { name: 'noc', label: 'NOC', type: 'select', options: 'noc' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

const KEEP = PURCHASE_FIELDS.filter((f) => f.type !== 'calc' && f.name !== 'stock_code').map((f) => f.name);

export default function Purchase() {
  const [edit, setEdit] = useState(null);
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
    { key: 'brokerage', label: 'Brokerage', r: 1, render: (v) => inr(v.brokerage) },
    { key: 'transport', label: 'Transport', r: 1, render: (v) => inr(v.transport) },
    { key: 'repair_cost', label: 'Repair (auto)', r: 1, render: (v) => inr(v.repair_cost) },
    { key: 'other_expenses', label: 'Other expenses', r: 1, render: (v) => inr(v.other_expenses) },
    { key: 'total_costing', label: 'Total purchase costing', r: 1, render: (v) => <b>{inr(v.total_costing)}</b> },
    { key: 'paid_cash', label: 'Paid in cash', r: 1, render: (v) => inr(v.paid_cash) },
    { key: 'paid_account', label: 'Paid from account', r: 1, render: (v) => inr(v.paid_account) },
    { key: 'account_name', label: 'Account' },
    { key: 'purchase_due', label: 'Due payment', r: 1, render: (v) => <span className={v.purchase_due > 0 ? 'neg' : ''}>{inr(v.purchase_due)}</span> },
    { key: 'doc_owner', label: 'Owner document' },
    { key: 'doc_rc', label: 'Registration certificate' },
    { key: 'doc_tax', label: 'Tax / token' },
    { key: 'insurance_validity', label: 'Insurance validity', render: (v) => dmy(v.insurance_validity) },
    { key: 'noc', label: 'NOC' },
    { key: 'status', label: 'Status', render: (v) => <Pill v={v.status} /> },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="vehicles" columns={cols} frozen={4} reload={reload} exportName="purchase" searchPlaceholder="Search stock ID, model, reg no, seller…"
        filters={[{ key: 'vehicle_type', label: 'Vehicle type', options: 'vehicle_type' }]}
        boxes={(s) => <Boxes items={[
          { icon: '🛒', label: 'Total purchased', value: s.purchased ?? 0, sub: 'selected dates' },
          { icon: '💸', label: 'Total purchase expense', value: inr(s.total_expense), sub: 'vehicle purchase only' },
          { icon: '💵', label: 'Total cash expense', value: inr(s.cash_expense), sub: 'vehicle purchase only' },
          { icon: '🏛', label: 'Total A/C expense', value: inr(s.account_expense), sub: 'vehicle purchase only' },
          { icon: '⏳', label: 'Amount to be paid (due)', value: inr(s.due_all), sub: 'all purchases' },
          { icon: '🚨', label: 'Total unpaid challan', value: inr(s.unpaid_challan) },
        ]} />}
        addLabel="Add New Purchase"
        onAdd={() => setEdit({ purchase_date: today(), vehicle_type: 'Bike', fuel: 'Petrol', status: 'In repair', doc_owner: 'No', doc_rc: 'No', doc_tax: 'No', repair_cost: 0 })}
        onRowClick={setEdit} noteTitle={(v) => v.stock_code}
        onNoteEdit={(v, note) => api(`vehicles/${v.id}`, { method: 'PUT', body: { note } })} />
      {edit && <FormModal title={edit.id ? `Edit purchase · ${edit.stock_code}` : 'Add new purchase'} endpoint="vehicles" id={edit.id} fields={PURCHASE_FIELDS} initial={edit}
        prepare={(f) => Object.fromEntries(KEEP.filter((k) => k in f && !(k === 'status' && f.status === 'Sold')).map((k) => [k, f[k]]))}
        onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel="Save purchase" />}
    </>
  );
}
