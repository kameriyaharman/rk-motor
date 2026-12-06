import { useState } from 'react';
import { api } from '../api';
import ListPage from '../components/ListPage';
import { FormModal } from '../components/Form';
import { Boxes, Modal, Pill, Err, useApp } from '../components/ui';
import { inr, num, dmy } from '../format';

const STOCK_FIELDS = [
  { section: 'From purchase (read-only)', name: 'stock_code', label: 'Stock ID', auto: true },
  { name: 'vehicle', label: 'Vehicle', auto: true },
  { name: 'reg_number', label: 'Reg number', auto: true },
  { name: 'total_costing_txt', label: 'Total purchase costing', auto: true },
  { section: 'Set manually in stock tab', name: 'tag_price', label: 'Tag price (shown on website)', type: 'money' },
  { name: 'min_price', label: 'Minimum selling price', type: 'money', hint: 'Never shown on the website' },
  { name: 'finance_down', label: 'Finance facility (down payment)', type: 'money', hint: 'Leave empty = only cash' },
  { name: 'status', label: 'Status', type: 'select', options: 'stock_status' },
  { name: 'insurance_validity', label: 'Insurance validity', type: 'date' },
  { name: 'km_run', label: 'KM run', type: 'number' },
  { name: 'fuel', label: 'Fuel', type: 'select', options: 'fuel' },
  { name: 'show_on_website', label: 'Show on website', type: 'checkbox' },
  { name: 'description', label: 'Website description', type: 'textarea' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

function Photos({ v, onClose, onChanged }) {
  const [veh, setVeh] = useState(v);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const upload = async (files) => {
    setErr(''); setBusy(true);
    try {
      const fd = new FormData();
      [...files].forEach((f) => fd.append('photos[]', f));
      setVeh(await api(`vehicles/${veh.id}/photos`, { method: 'POST', form: fd })); onChanged();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const save = async (photos) => { try { setVeh(await api(`vehicles/${veh.id}/photos`, { method: 'PUT', body: { photos } })); onChanged(); } catch (e) { setErr(e.message); } };
  const move = (i, d) => { const p = [...veh.photos]; const [x] = p.splice(i, 1); p.splice(i + d, 0, x); save(p); };
  return (
    <Modal title={`Website photos · ${veh.stock_code} · ${veh.make_model}`} onClose={onClose} footer={<button className="btn" onClick={onClose}>Done</button>}>
      <Err msg={err} />
      <p className="muted">First photo is the cover. Upload front, back, both sides, odometer and engine (JPG/PNG/WEBP, under 8 MB each, max 15).</p>
      <div className="photos">
        {veh.photo_urls.map((u, i) => (
          <div className="ph" key={u}>
            <img src={u} alt="" />
            <button title="Remove" onClick={() => save(veh.photos.filter((_, j) => j !== i))}>✕</button>
            {i > 0 && <button title="Move left" style={{ left: 3, right: 'auto' }} onClick={() => move(i, -1)}>‹</button>}
          </div>
        ))}
      </div>
      <label className="btn primary" style={{ display: 'inline-block', marginTop: 12 }}>
        {busy ? 'Uploading…' : '＋ Add photos'}
        <input type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
      </label>
    </Modal>
  );
}

export default function Stock() {
  const { user } = useApp();
  const admin = user.role === 'admin';
  const [edit, setEdit] = useState(null);
  const [photos, setPhotos] = useState(null);
  const [reload, setReload] = useState(0);
  const r = () => setReload((x) => x + 1);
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
    { key: 'insurance_validity', label: 'Insurance validity', render: (v) => dmy(v.insurance_validity) },
    { key: 'tag_price', label: 'Tag price', r: 1, render: (v) => inr(v.tag_price) },
    { key: 'min_price', label: 'Minimum selling price', r: 1, render: (v) => inr(v.min_price) },
    admin && { key: 'total_costing', label: 'Total costing', r: 1, render: (v) => <span className="hl hl-cost">{inr(v.total_costing)}</span> },
    { key: 'finance_down', label: 'Finance facility (down)', r: 1, render: (v) => (v.finance_down === null ? <span className="muted">Only cash</span> : num(v.finance_down)), excel: (v) => v.finance_down ?? 'Only cash' },
    { key: 'status', label: 'Status', render: (v) => <Pill v={v.status} /> },
    { key: 'photos', label: 'Website', render: (v) => <button className="btn small" onClick={(e) => { e.stopPropagation(); setPhotos(v); }}>📷 {v.photos.length}{v.show_on_website ? '' : ' · hidden'}</button>, excel: (v) => v.photos.length },
    { key: 'note', label: 'Note' },
  ];
  return (
    <>
      <ListPage endpoint="vehicles" query={{ view: 'stock' }} columns={cols.filter(Boolean)} frozen={1} reload={reload} exportName="stock" dateRange="open"
        searchPlaceholder="Search stock ID, model, reg no…"
        filters={[{ key: 'vehicle_type', label: 'Vehicle type', options: 'vehicle_type' }, { key: 'status', label: 'Status', options: 'stock_status' }]}
        boxes={(s) => <Boxes items={[
          { icon: '🏍', label: 'Total stock', value: s.total ?? 0 },
          { icon: '🏍', label: 'Total bike', value: s.bikes ?? 0 },
          { icon: '🛵', label: 'Total scooty', value: s.scooty ?? 0 },
          Number(s.cars) > 0 && { icon: '🚗', label: 'Total car', value: s.cars },
          { icon: '✅', label: 'Ready to sell', value: s.ready ?? 0 },
        ]} />}
        onRowClick={admin ? (v) => setEdit(v) : undefined} noteTitle={(v) => v.stock_code}
        onNoteEdit={(v, note) => (admin ? api(`vehicles/${v.id}`, { method: 'PUT', body: { note } }) : api(`my-notes/vehicle/${v.id}`, { method: 'PUT', body: { note } }))} />
      {edit && <FormModal title={`Edit stock · ${edit.stock_code}`} endpoint="vehicles" id={edit.id} fields={STOCK_FIELDS}
        initial={{ ...edit, vehicle: `${edit.vehicle_type} · ${edit.make_model}`, total_costing_txt: inr(edit.total_costing), show_on_website: !!Number(edit.show_on_website) }}
        prepare={(f) => ({ tag_price: f.tag_price, min_price: f.min_price, finance_down: f.finance_down, status: edit.status === 'Sold' ? undefined : f.status, insurance_validity: f.insurance_validity, km_run: f.km_run, fuel: f.fuel, show_on_website: f.show_on_website, description: f.description, note: f.note })}
        onClose={() => setEdit(null)} onSaved={r} />}
      {photos && <Photos v={photos} onClose={() => setPhotos(null)} onChanged={r} />}
      <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Vehicles come from the Purchase tab. Sold vehicles get status “Sold” automatically.</div>
    </>
  );
}
