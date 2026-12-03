import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Pill } from '../components/ui';
import { inr, dmy, today } from '../format';

const FIELDS = [
  { section: 'Lead details', name: 'lead_code', label: 'Lead ID', auto: true, placeholder: 'auto' },
  { name: 'lead_date', label: 'Date', type: 'date', required: true },
  { name: 'name', label: 'Name', required: true },
  { name: 'address', label: 'Address' },
  { name: 'phone', label: 'Phone no. (10 digits)', type: 'phone', required: true },
  { name: 'purpose', label: 'Purpose of visit', type: 'select', options: 'lead_purpose' },
  { name: 'source', label: 'Source', type: 'select', options: 'lead_source' },
  { name: 'preferred_model', label: 'Preferred model (text)' },
  { name: 'budget', label: 'Budget', type: 'money' },
  { name: 'purchase_mode', label: 'Purchase mode', type: 'select', options: 'purchase_mode' },
  { name: 'status', label: 'Status', type: 'select', options: 'lead_status' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

const EXTRA_LABEL = { form: 'Website form', message: 'Message', test_ride_date: 'Test ride date', reg_no: 'Reg no', model: 'Model', year: 'Year', km: 'KM', owner: 'Owner',
  loan_running: 'Loan running', expected_price: 'Expected price', sell_or_exchange: 'Sell / exchange', occupation: 'Occupation', monthly_income: 'Monthly income', down_payment: 'Down payment', service: 'Service' };

function WebsiteDetails({ extra }) {
  if (!extra || !Object.keys(extra).length) return null;
  return (
    <div className="card" style={{ marginBottom: 12 }}>
      <h4>From website</h4>
      {Object.entries(extra).filter(([k]) => k !== 'photos' && k !== 'photo_urls').map(([k, v]) => <div className="kv" key={k}><span>{EXTRA_LABEL[k] || k}</span><span>{String(v)}</span></div>)}
      {extra.photo_urls && <div className="photos" style={{ marginTop: 8 }}>{extra.photo_urls.map((u) => <a className="ph" key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" /></a>)}</div>}
    </div>
  );
}

export default function Leads() {
  const [edit, setEdit] = useState(null);
  const [reload, setReload] = useState(0);
  const cols = [
    { key: 'lead_code', label: 'Lead ID', render: (l) => <b>{l.lead_code}</b> },
    { key: 'lead_date', label: 'Date', render: (l) => dmy(l.lead_date) },
    { key: 'name', label: 'Name' },
    { key: 'address', label: 'Address' },
    { key: 'phone', label: 'Phone no', render: (l) => <a href={`tel:${l.phone}`} onClick={(e) => e.stopPropagation()}>{l.phone}</a> },
    { key: 'purpose', label: 'Purpose of visit' },
    { key: 'source', label: 'Source', render: (l) => (l.source === 'Website' ? <span className="pill blue">Website</span> : l.source) },
    { key: 'preferred_model', label: 'Preferred model' },
    { key: 'budget', label: 'Budget', r: 1, render: (l) => inr(l.budget) },
    { key: 'purchase_mode', label: 'Purchase mode' },
    { key: 'status', label: 'Status', render: (l) => <Pill v={l.status} /> },
    { key: 'whatsapp', label: 'WhatsApp', render: (l) => <a className="btn small" target="_blank" rel="noreferrer" href={`https://wa.me/91${l.phone}`} onClick={(e) => e.stopPropagation()}>💬</a>, excel: () => '' },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="leads" columns={cols} reload={reload} exportName="leads" searchPlaceholder="Search name, phone, lead ID…"
        filters={[{ key: 'source', label: 'Source', options: 'lead_source' }, { key: 'status', label: 'Status', options: 'lead_status' }]}
        boxes={(s) => <Boxes items={[
          { icon: '👥', label: 'This month total lead', value: s.month_total ?? 0 },
          { icon: '🆕', label: 'New lead', value: s.month_new ?? 0 },
          { icon: '⏳', label: 'Leads in process', value: s.in_process ?? 0 },
        ]} />}
        addLabel="Add New Lead" onAdd={() => setEdit({ lead_date: today(), source: 'Walk-in', status: 'New' })}
        onRowClick={setEdit} noteTitle={(l) => l.lead_code}
        onNoteEdit={(l, note) => api(`leads/${l.id}`, { method: 'PUT', body: { note } })} />
      {edit && <FormModal title={edit.id ? `Edit lead · ${edit.lead_code}` : 'Add new lead'} endpoint="leads" id={edit.id} fields={FIELDS} initial={edit}
        top={() => <WebsiteDetails extra={edit.extra} />}
        prepare={({ lead_code, extra, stock_code, created_at, ...f }) => f}
        onClose={() => setEdit(null)} onSaved={() => setReload((x) => x + 1)} saveLabel="Save lead" />}
    </>
  );
}
