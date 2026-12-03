import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, NoteButton } from '../components/ui';
import { inr, dmy, today } from '../format';

const FIELDS = [
  { name: 'entry_date', label: 'Date', type: 'date' },
  { name: 'type', label: 'Type', type: 'select', options: [{ value: 'in', label: 'Cash / A/C in' }, { value: 'out', label: 'Out' }, { value: 'transfer', label: 'Transfer (e.g. cash deposit)' }] },
  { name: 'amount', label: 'Amount', type: 'money' },
  { name: 'from_account_id', label: 'From', type: 'select', options: 'accounts', show: (f) => f.type !== 'in' },
  { name: 'to_account_id', label: 'To account', type: 'select', options: 'accounts', show: (f) => f.type !== 'out' },
  { name: 'purpose', label: 'Purpose', wide: true },
  { name: 'note', label: 'Note (bigger area)', type: 'textarea' },
];

export default function Accounts() {
  const [add, setAdd] = useState(false);
  const [reload, setReload] = useState(0);
  const cols = [
    { key: 'entry_date', label: 'Date', render: (l) => dmy(l.entry_date) },
    { key: 'direction', label: 'In / Out', render: (l) => <span className={'pill ' + (l.direction === 'in' ? 'green' : 'red')}>{l.direction === 'in' ? 'In' : 'Out'}</span> },
    { key: 'amount', label: 'Amount', r: 1, render: (l) => <b className={l.direction === 'in' ? 'pos' : 'neg'}>{inr(l.amount)}</b> },
    { key: 'account_name', label: 'Cash / Account' },
    { key: 'from_tab', label: 'From tab', render: (l) => `${l.from_tab}${l.ref ? ' · ' + l.ref : ''}`, excel: (l) => `${l.from_tab}${l.ref ? ' · ' + l.ref : ''}` },
    { key: 'purpose', label: 'Purpose' },
    { key: 'note', label: 'Note', render: (l) => <NoteButton note={l.note} title="Note" /> },
    { key: 'del', label: '', render: (l) => (l.source === 'manual' ? <button className="btn small ghost danger" onClick={async () => { if (confirm('Delete this manual entry?')) { await api(`ledger/${l.id}`, { method: 'DELETE' }); setReload((x) => x + 1); } }}>✕</button> : null), excel: () => '' },
  ];
  return (
    <>
      <ListPage endpoint="ledger" columns={cols} reload={reload} exportName="accounts" searchPlaceholder="Search purpose, stock ID…"
        filters={[{ key: 'direction', label: 'In / Out', options: [{ value: 'in', label: 'In' }, { value: 'out', label: 'Out' }] }, { key: 'account_id', label: 'Bank / Cash', options: 'accounts' }]}
        boxes={(s) => <Boxes items={[
          ...(s.accounts || []).map((a) => ({ icon: a.type === 'cash' ? '💵' : '🏛', label: a.type === 'cash' ? 'Total cash in hand' : a.name, value: inr(a.balance) })),
          { icon: '💰', label: 'Total balance in accounts', value: inr(s.bank), sub: `${(s.accounts || []).filter((a) => a.type === 'bank').length} banks` },
        ]} />}
        addLabel="Cash / Balance In-Out" onAdd={() => setAdd(true)} />
      {add && <FormModal title="Cash / balance in or out" endpoint="ledger" fields={FIELDS} initial={{ entry_date: today(), type: 'transfer' }}
        onClose={() => setAdd(false)} onSaved={() => setReload((x) => x + 1)} saveLabel="Record" />}
      <div className="muted" style={{ fontSize: 12 }}>Entries from Purchase, Repair, Sales, Finance, Name Transfer, Insurance, Expenses and Salary are created automatically — edit them in their own tab.</div>
    </>
  );
}
