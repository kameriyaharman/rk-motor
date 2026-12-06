import { useEffect, useState } from 'react';
import writeXlsxFile from 'write-excel-file';
import { api } from '../api';
import { FormModal } from '../components/Form';
import { Boxes, Err, Pill } from '../components/ui';
import { inr, dmy, today, toNum } from '../format';

const STAFF_FIELDS = [
  { name: 'staff_code', label: 'Staff ID', auto: true, placeholder: 'auto' },
  { name: 'name', label: 'Name', required: true },
  { name: 'address', label: 'Address' },
  { name: 'phone', label: 'Phone number', type: 'phone' },
  { name: 'joining_date', label: 'Date of joining', type: 'date' },
  { name: 'designation', label: 'Designation' },
  { name: 'monthly_salary', label: 'Monthly salary (fixed)', type: 'money' },
  { name: 'working_days', label: 'Monthly working days (fixed)', type: 'number' },
  { name: 'notice_period', label: 'Notice period' },
  { name: 'password', label: 'Mobile login password', placeholder: 'min 6 characters', hint: (f) => (f.username ? `Login: ${f.staff_code} — leave empty to keep the current password` : 'Staff log in with their Staff ID and this password') },
  { name: 'active', label: 'Active', type: 'checkbox', show: (f) => !!f.id },
];

const SAL_FIELDS = [
  { section: 'From attendance', name: 'att', label: 'Attendance', auto: true },
  { name: 'attendance_pay', label: 'Attendance payment', type: 'calc', value: (f) => f.attendance_pay },
  { name: 'half_day_pay', label: 'Half day payment', type: 'calc', value: (f) => f.half_day_pay },
  { section: 'This month', name: 'incentive', label: '+ Incentive', type: 'money' },
  { name: 'previous_due', label: '+ Previous due', type: 'money' },
  { name: 'deduction', label: '− Deduction', type: 'money' },
  { name: 'advance', label: '− Advance payment', type: 'money' },
  { name: 'final', label: 'Final amount = calculated', type: 'calc', value: (f) => Math.round(toNum(f.attendance_pay) + toNum(f.half_day_pay) + toNum(f.incentive) + toNum(f.previous_due) - toNum(f.deduction) - toNum(f.advance)) },
  { section: 'Payment', name: 'payment_status', label: 'Payment status', type: 'select', options: 'salary_status' },
  { name: 'payment_date', label: 'Payment date', type: 'date', show: (f) => f.payment_status === 'Paid' },
  { name: 'paid_amount', label: 'Paid amount', type: 'money', show: (f) => f.payment_status === 'Paid', hint: 'Empty = final amount' },
  { name: 'account_id', label: 'Paid from', type: 'select', options: 'accounts', show: (f) => f.payment_status === 'Paid' },
  { name: 'note', label: 'Note', type: 'textarea' },
];

export default function Staff() {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [staff, setStaff] = useState([]);
  const [err, setErr] = useState('');
  const [editStaff, setEditStaff] = useState(null);
  const [editSal, setEditSal] = useState(null);
  const load = () => {
    api('salaries', { query: { month, search } }).then(setData).catch((e) => setErr(e.message));
    api('staff').then(setStaff).catch(() => {});
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [month, search]);

  const exportX = () => writeXlsxFile([
    ['Staff ID', 'Name', 'Designation', 'Joining', 'Monthly salary', 'Days present', 'Attendance pay', 'Half days', 'Half day pay', 'Incentive', 'Previous due', 'Deduction', 'Advance', 'Final amount', 'Status', 'Payment date'].map((v) => ({ value: v, fontWeight: 'bold' })),
    ...data.rows.map((r) => [r.staff_code, r.name, r.designation, dmy(r.joining_date), r.monthly_salary, r.days_present, r.attendance_pay, r.half_days, r.half_day_pay, +r.incentive, +r.previous_due, +r.deduction, +r.advance, r.final_amount, r.payment_status, dmy(r.payment_date)]
      .map((v) => (typeof v === 'number' ? { value: v, type: Number } : { value: v ?? '' }))),
  ], { fileName: `salary_${month}.xlsx` });

  const inactive = staff.filter((s) => !Number(s.active));
  return (
    <>
      <div className="toolbar">
        <input className="search" placeholder="🔍 Search staff ID, name…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <button className="btn" onClick={exportX} disabled={!data}>⬇ Export to Excel</button>
        <button className="btn primary" onClick={() => setEditStaff({ working_days: 26, joining_date: today() })}>＋ Register New Staff</button>
      </div>
      <Err msg={err} />
      {data && <Boxes items={[
        { icon: '👔', label: 'Total salary this month', value: inr(data.rows.reduce((a, r) => a + r.final_amount, 0)), sub: `${data.rows.length} staff` },
        { icon: '✅', label: 'Salary paid', value: inr(data.rows.reduce((a, r) => a + (r.payment_status === 'Paid' ? Number(r.paid_amount) : 0), 0)) },
        { icon: '⏳', label: 'Salary payment due', value: inr(data.rows.reduce((a, r) => a + Math.max(0, r.dues), 0)), sub: `${data.rows.filter((r) => r.dues > 0).length} staff not fully paid` },
      ]} />}
      <div className="tablewrap">
        <table className="grid">
          <thead><tr>{['Staff ID', 'Staff name', 'Designation', 'Joining date', 'Monthly salary', 'Attendance payment', 'Half day payment', 'Incentive', 'Previous due', 'Deduction', 'Advance payment', 'Final amount', 'Payment status', 'Payment date', 'Salary due', ''].map((h, i) => <th key={i} className={i >= 4 && i <= 11 ? 'r' : ''}>{h}</th>)}</tr></thead>
          <tbody>
            {data?.rows.map((r) => (
              <tr key={r.staff_id} className="click" onClick={() => setEditSal({ ...r, att: `${r.days_present} P · ${r.half_days} H/D · ${r.absent} A · ${r.week_off} W/O`, paid_amount: r.payment_status === 'Paid' ? r.paid_amount : '' })}>
                <td><b>{r.staff_code}</b></td><td>{r.name}</td><td>{r.designation}</td><td>{dmy(r.joining_date)}</td>
                <td className="r">{inr(r.monthly_salary)}</td>
                <td className="r">{inr(r.attendance_pay)}<br /><small className="muted">{r.days_present} days</small></td>
                <td className="r">{inr(r.half_day_pay)}<br /><small className="muted">{r.half_days} H/D</small></td>
                <td className="r">{inr(r.incentive)}</td><td className="r">{inr(r.previous_due)}</td><td className="r">{inr(r.deduction)}</td><td className="r">{inr(r.advance)}</td>
                <td className="r"><b>{inr(r.final_amount)}</b></td>
                <td><Pill v={r.payment_status} /></td><td>{dmy(r.payment_date)}</td><td className="r"><span className={r.dues > 0 ? 'neg' : ''}>{inr(r.dues)}</span></td>
                <td><button className="btn small" onClick={(e) => { e.stopPropagation(); setEditStaff({ ...staff.find((s) => Number(s.id) === r.staff_id) }); }}>Edit staff</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && !data.rows.length && <div className="empty">No staff yet — register your first staff member</div>}
      </div>
      {inactive.length > 0 && <p className="muted">Inactive: {inactive.map((s) => <button key={s.id} className="btn small ghost" onClick={() => setEditStaff(s)}>{s.staff_code} {s.name}</button>)}</p>}
      <div className="card" style={{ marginTop: 14, maxWidth: 560 }}>
        <h4>How salary is calculated</h4>
        <div className="kv"><span>Daily pay</span><span>Monthly salary ÷ working days (26)</span></div>
        <div className="kv"><span>Attendance payment</span><span>Daily pay × full days present</span></div>
        <div className="kv"><span>Half day payment</span><span>50% of daily pay × half days</span></div>
        <div className="kv total"><span>Final amount</span><span>+ incentive + previous due − deduction − advance</span></div>
      </div>
      {editStaff && <FormModal title={editStaff.id ? `Edit staff · ${editStaff.staff_code}` : 'Register new staff'} endpoint="staff" id={editStaff.id} fields={STAFF_FIELDS}
        initial={{ ...editStaff, active: editStaff.id ? !!Number(editStaff.active) : true }}
        prepare={({ name, address, phone, joining_date, designation, monthly_salary, working_days, notice_period, password, active }) => ({ name, address, phone, joining_date, designation, monthly_salary, working_days, notice_period, password, ...(editStaff.id ? { active } : {}) })}
        onClose={() => setEditStaff(null)} onSaved={load} saveLabel={editStaff.id ? 'Save' : 'Register'} />}
      {editSal && <FormModal title={`Salary · ${editSal.name} · ${month}`} endpoint={`salaries/${editSal.staff_id}`} id={month} fields={SAL_FIELDS} initial={editSal}
        prepare={({ incentive, previous_due, deduction, advance, payment_status, payment_date, paid_amount, account_id, note }) => ({ incentive, previous_due, deduction, advance, payment_status, payment_date: payment_status === 'Paid' ? payment_date || today() : null, paid_amount: paid_amount || 0, account_id, note })}
        onClose={() => setEditSal(null)} onSaved={load} />}
    </>
  );
}
