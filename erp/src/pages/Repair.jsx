import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Pill, useApp } from '../components/ui';
import { inr, dmy, today, toNum } from '../format';

const FIELDS = [
  { section: 'Vehicle (type stock ID)', name: 'stock_code', label: 'Stock ID', type: 'stock', required: true },
  { name: 'purchase_date', label: 'Purchase date', auto: true },
  { name: 'vehicle_type', label: 'Vehicle type', auto: true },
  { name: 'make_model', label: 'Make & model', auto: true },
  { name: 'colour', label: 'Colour', auto: true },
  { name: 'reg_number', label: 'Reg number', auto: true },
  { name: 'repair_date', label: 'Repair date', type: 'date' },
  { name: 'garage', label: 'Assigned garage' },
  { name: 'work_type', label: 'Work type', wide: true },
  { section: 'Payment', name: 'expenses', label: 'Expenses', type: 'money' },
  { name: 'paid_cash', label: 'Payment in cash', type: 'money' },
  { name: 'paid_bank', label: 'Payment from bank', type: 'money' },
  { name: 'account_id', label: 'Paid by (bank)', type: 'select', options: 'banks', show: (f) => toNum(f.paid_bank) > 0 },
  { name: 'due', label: 'Due = calculated', type: 'calc', value: (f) => toNum(f.expenses) - toNum(f.paid_cash) - toNum(f.paid_bank) },
  { name: 'status', label: 'Status', type: 'select', options: 'repair_status', hint: 'Only “Paid” repairs are added to purchase costing' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

const fill = (v, f) => ({ ...f, stock_code: v.stock_code, purchase_date: dmy(v.purchase_date), vehicle_type: v.vehicle_type, make_model: v.make_model, colour: v.colour, reg_number: v.reg_number });

export default function Repair() {
  const { meta } = useApp();
  const paidFrom = [{ value: 'Cash', label: 'Cash' }, ...meta.accounts.filter((a) => a.type === 'bank').map((a) => ({ value: a.id, label: a.name }))];
  const [edit, setEdit] = useState(null);
  const [reload, setReload] = useState(0);
  const cols = [
    { key: 'stock_code', label: 'Stock ID', render: (r) => <b>{r.stock_code}</b> },
    { key: 'repair_date', label: 'Repair date', render: (r) => dmy(r.repair_date) },
    { key: 'purchase_date', label: 'Purchase date', render: (r) => dmy(r.purchase_date) },
    { key: 'vehicle_type', label: 'Vehicle type' },
    { key: 'make_model', label: 'Make & model' },
    { key: 'colour', label: 'Colour' },
    { key: 'reg_number', label: 'Reg number' },
    { key: 'garage', label: 'Assigned garage' },
    { key: 'work_type', label: 'Work type' },
    { key: 'expenses', label: 'Expenses', r: 1, render: (r) => inr(r.expenses) },
    { key: 'paid_cash', label: 'Payment in cash', r: 1, render: (r) => inr(r.paid_cash) },
    { key: 'paid_bank', label: 'Payment from bank', r: 1, render: (r) => inr(r.paid_bank) },
    { key: 'account_name', label: 'Paid by' },
    { key: 'due', label: 'Due', r: 1, render: (r) => <span className={r.due > 0 ? 'neg' : ''}>{inr(r.due)}</span> },
    { key: 'status', label: 'Status', render: (r) => <Pill v={r.status} /> },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="repairs" columns={cols} reload={reload} exportName="repairs" searchPlaceholder="Search stock ID, reg no, garage…"
        filters={[{ key: 'vehicle_type', label: 'Vehicle type', options: 'vehicle_type' }, { key: 'status', label: 'Status', options: 'repair_status' }, { key: 'paid_from', label: 'Paid from', options: paidFrom }]}
        boxes={(s) => <Boxes items={[
          { icon: '🔧', label: 'This month total repair expense', value: inr(s.month_expense) },
          { icon: '🏍', label: 'Vehicles in repair', value: s.in_repair ?? 0 },
          { icon: '⏳', label: 'Repair due', value: inr(s.due) },
        ]} />}
        addLabel="Add New Repair" onAdd={() => setEdit({ repair_date: today(), status: 'Paid' })}
        onRowClick={(r) => setEdit({ ...r, purchase_date: dmy(r.purchase_date) })} noteTitle={(r) => r.stock_code}
        onNoteEdit={(r, note) => api(`repairs/${r.id}`, { method: 'PUT', body: { note } })} />
      {edit && <FormModal title={edit.id ? `Edit repair · ${edit.stock_code}` : 'Add new repair'} endpoint="repairs" id={edit.id} fields={FIELDS} initial={edit}
        onLookup={fill}
        prepare={(f) => ({ stock_code: f.stock_code, repair_date: f.repair_date, garage: f.garage, work_type: f.work_type, expenses: f.expenses, paid_cash: f.paid_cash, paid_bank: f.paid_bank, account_id: toNum(f.paid_bank) > 0 ? f.account_id : null, status: f.status, note: f.note })}
        onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel="Save repair" />}
    </>
  );
}
