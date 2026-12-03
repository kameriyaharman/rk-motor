import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes } from '../components/ui';
import { inr, dmy, today } from '../format';

const FIELDS = [
  { name: 'expense_date', label: 'Date', type: 'date', required: true },
  { name: 'expense_type', label: 'Expense type', type: 'select', options: 'expense_type', required: true,
    hint: (f) => (f.expense_type === 'Dividend' ? 'Dividend reduces cash/bank but is not counted as a business expense in profit' : 'Staff salary is paid from the Staff & Salary tab') },
  { name: 'other_type', label: 'Other expense (if type = other)', show: (f) => f.expense_type === 'Other' },
  { name: 'amount', label: 'Amount', type: 'money', required: true },
  { name: 'account_id', label: 'Paid by', type: 'select', options: 'accounts', required: true },
  { name: 'paid_to', label: 'Paid to' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

export default function Expenses() {
  const [edit, setEdit] = useState(null);
  const [reload, setReload] = useState(0);
  const cols = [
    { key: 'expense_date', label: 'Date', render: (e) => dmy(e.expense_date) },
    { key: 'expense_type', label: 'Expense type', render: (e) => (e.expense_type === 'Other' ? e.other_type : e.expense_type) },
    { key: 'amount', label: 'Amount', r: 1, render: (e) => inr(e.amount) },
    { key: 'account_name', label: 'Paid by' },
    { key: 'paid_to', label: 'Paid to' },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="expenses" columns={cols} reload={reload} exportName="expenses" searchPlaceholder="Search type, paid to…"
        filters={[{ key: 'expense_type', label: 'Expense type', options: 'expense_type' }, { key: 'cash_account', label: 'Cash / A/C', options: ['Cash', 'Account'] }]}
        boxes={(s) => <Boxes items={[
          { icon: '🧾', label: 'Total expenses', value: inr(s.total), sub: 'selected dates' },
          { icon: '💵', label: 'Total cash expense', value: inr(s.cash) },
          { icon: '🏛', label: 'Total A/C expense (all bank)', value: inr(s.account) },
        ]} />}
        addLabel="Add New Expense" onAdd={() => setEdit({ expense_date: today() })} onRowClick={setEdit}
        noteTitle={(e) => e.expense_type} onNoteEdit={(e, note) => api(`expenses/${e.id}`, { method: 'PUT', body: { note } })} />
      {edit && <FormModal title={edit.id ? 'Edit expense' : 'Add new expense'} endpoint="expenses" id={edit.id} fields={FIELDS} initial={edit}
        prepare={({ expense_date, expense_type, other_type, amount, account_id, paid_to, note }) => ({ expense_date, expense_type, other_type, amount, account_id, paid_to, note })}
        extra={(f) => edit.id ? <button className="btn danger" style={{ marginRight: 'auto' }} onClick={async () => { if (confirm('Delete this expense?')) { await api(`expenses/${edit.id}`, { method: 'DELETE' }); setEdit(null); setReload((x) => x + 1); } }}>Delete</button> : null}
        onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel="Save expense" />}
    </>
  );
}
