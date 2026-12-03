import { useEffect, useState } from 'react';
import { api } from '../api';
import { Boxes, Err, Modal } from '../components/ui';
import { monthStart, today } from '../format';

const days = (from, to) => {
  const out = [];
  for (let d = new Date(from + 'T00:00:00'); d <= new Date(to + 'T00:00:00'); d.setDate(d.getDate() + 1)) {
    out.push(new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10));
    if (out.length > 62) break;
  }
  return out;
};

export default function Attendance() {
  const [staff, setStaff] = useState([]);
  const [sid, setSid] = useState('');
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);

  useEffect(() => { api('staff').then((s) => { const a = s.filter((x) => Number(x.active)); setStaff(a); if (a[0]) setSid(String(a[0].id)); }).catch((e) => setErr(e.message)); }, []);
  const load = () => { if (sid) api('attendance', { query: { staff_id: sid, from, to } }).then(setData).catch((e) => setErr(e.message)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [sid, from, to]);

  const byDate = Object.fromEntries((data?.rows || []).map((r) => [r.att_date, r]));
  const list = days(from, to);
  const save = async () => {
    try { await api('attendance', { method: 'PUT', body: edit }); setEdit(null); load(); } catch (e) { setErr(e.message); }
  };
  const s = data?.summary || {};
  return (
    <>
      <Boxes items={[
        { icon: '✅', label: 'Present', value: s.P ?? 0, sub: 'selected dates' },
        { icon: '❌', label: 'Absent', value: s.A ?? 0 },
        { icon: '🛌', label: 'W/O', value: s.WO ?? 0 },
        { icon: '½', label: 'H/D', value: s.HD ?? 0 },
      ]} />
      <div className="toolbar">
        <select value={sid} onChange={(e) => setSid(e.target.value)} style={{ minWidth: 260 }}>
          {staff.map((x) => <option key={x.id} value={x.id}>{x.staff_code} · {x.name} · {x.designation}</option>)}
        </select>
        <div className="daterange">📅<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />→<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button className="btn primary" disabled={!sid} onClick={() => setEdit({ staff_id: Number(sid), att_date: today(), status: 'P', in_time: '10:00', out_time: '19:30' })}>＋ Mark / Edit (admin)</button>
      </div>
      <Err msg={err} />
      {!staff.length && <div className="empty">Register staff in the Staff & Salary tab first.</div>}
      {data && (
        <div className="tablewrap" style={{ maxHeight: 'none', minHeight: 0 }}>
          <table className="grid att-table">
            <thead><tr><th className="frozen">Date</th>{list.map((d) => <th key={d}>{d.slice(8)}</th>)}</tr></thead>
            <tbody>
              <tr><td className="frozen">Status</td>{list.map((d) => {
                const r = byDate[d];
                return <td key={d} className={r ? 'att-' + r.status : 'muted'} style={{ cursor: 'pointer' }} title="Click to change"
                  onClick={() => setEdit({ staff_id: Number(sid), att_date: d, status: r?.status || 'P', in_time: r?.in_time?.slice(0, 5) || '', out_time: r?.out_time?.slice(0, 5) || '' })}>{r ? (r.status === 'HD' ? 'H/D' : r.status) : '—'}</td>;
              })}</tr>
              <tr><td className="frozen">Joining time</td>{list.map((d) => <td key={d}>{byDate[d]?.in_time?.slice(0, 5) || ''}</td>)}</tr>
              <tr><td className="frozen">Leaving time</td>{list.map((d) => <td key={d}>{byDate[d]?.out_time?.slice(0, 5) || ''}</td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="muted" style={{ fontSize: 12 }}>Staff mark their own attendance for today from the mobile app (login with Staff ID). Only admin can change past days.</p>
      {edit && (
        <Modal size="sm" title={`Attendance · ${edit.att_date}`} onClose={() => setEdit(null)} footer={<>
          <button className="btn danger" style={{ marginRight: 'auto' }} onClick={async () => { await api('attendance', { method: 'PUT', body: { ...edit, status: '' } }); setEdit(null); load(); }}>Clear day</button>
          <button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" onClick={save}>Save</button>
        </>}>
          <div className="fgrid">
            <div className="field"><label>Date</label><input type="date" value={edit.att_date} onChange={(e) => setEdit({ ...edit, att_date: e.target.value })} /></div>
            <div className="field"><label>Status</label><select value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value })}>
              <option value="P">P · Present</option><option value="A">A · Absent</option><option value="WO">W/O · Week off</option><option value="HD">H/D · Half day</option></select></div>
            <div className="field"><label>Joining time</label><input type="time" value={edit.in_time} onChange={(e) => setEdit({ ...edit, in_time: e.target.value })} /></div>
            <div className="field"><label>Leaving time</label><input type="time" value={edit.out_time} onChange={(e) => setEdit({ ...edit, out_time: e.target.value })} /></div>
          </div>
        </Modal>
      )}
    </>
  );
}
