import { useEffect, useState } from 'react';
import writeXlsxFile from 'write-excel-file';
import { api } from '../api';
import { Boxes, Err, useApp } from '../components/ui';
import { inr, today } from '../format';

const sixMonthsAgo = () => { const d = new Date(); d.setMonth(d.getMonth() - 5, 1); return d.toISOString().slice(0, 8) + '01'; };
const COLS = [
  ['label', 'Month'], ['sold', 'Vehicles sold'], ['financed', 'Of which finance'], ['purchase', 'Purchase (month)'], ['revenue', 'Sale revenue'],
  ['sale_profit', 'Vehicle sale profit'], ['finance_profit', 'Finance profit'], ['insurance_profit', 'Insurance profit'], ['nt_profit', 'Name transfer profit'],
  ['expenses', 'Expenses'], ['salaries', 'Salaries'], ['net_profit', 'Net profit'],
];

export default function Report() {
  const { meta } = useApp();
  const [from, setFrom] = useState(sixMonthsAgo());
  const [to, setTo] = useState(today());
  const [vt, setVt] = useState('All');
  const [mode, setMode] = useState('All');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('report', { query: { from, to, vehicle_type: vt, selling_mode: mode } }).then(setD).catch((e) => setErr(e.message)); }, [from, to, vt, mode]);

  const exportX = () => writeXlsxFile([
    COLS.map(([, l]) => ({ value: l, fontWeight: 'bold' })),
    ...d.months.map((m) => COLS.map(([k]) => (k === 'label' ? { value: m.label } : { value: m[k], type: Number }))),
    COLS.map(([k]) => (k === 'label' ? { value: 'Total', fontWeight: 'bold' } : { value: d.totals[k], type: Number, fontWeight: 'bold' })),
  ], { fileName: `profit_report_${from}_${to}.xlsx` });

  const t = d?.totals || {};
  return (
    <>
      <div className="toolbar no-print">
        <span className="muted">Report type: Monthly summary</span>
        <div className="daterange">📅<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />→<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <select value={vt} onChange={(e) => setVt(e.target.value)}><option value="All">Vehicle type: All</option>{meta.options.vehicle_type.map((v) => <option key={v}>{v}</option>)}</select>
        <select value={mode} onChange={(e) => setMode(e.target.value)}><option value="All">Selling mode: All</option><option value="Cash">Cash</option>{meta.finance_partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <button className="btn" disabled={!d} onClick={exportX}>⬇ Export to Excel</button>
        <button className="btn primary" onClick={() => window.print()}>⬇ Download PDF</button>
      </div>
      <Err msg={err} />
      {d && <>
        <Boxes items={[
          { icon: '🏷', label: 'Total sales', value: `${t.sold} vehicles`, sub: `${d.months.length} months` },
          { icon: '🛒', label: 'Total purchase', value: inr(t.purchase) },
          { icon: '📈', label: 'Vehicle sale profit', value: inr(t.sale_profit) },
          { icon: '🏦', label: 'Finance + insurance + NT', value: inr(t.finance_profit + t.insurance_profit + t.nt_profit) },
          { icon: '🧾', label: 'Expenses + salaries', value: inr(t.expenses + t.salaries) },
          { icon: '💰', label: 'Net profit', value: inr(t.net_profit) },
        ]} />
        <div className="tablewrap" style={{ maxHeight: 'none', minHeight: 0 }}>
          <table className="grid">
            <thead><tr>{COLS.map(([k, l], i) => <th key={k} className={(i ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}>{l}</th>)}</tr></thead>
            <tbody>
              {d.months.map((m) => <tr key={m.month}>{COLS.map(([k], i) => <td key={k} className={(i ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}>{k === 'label' ? m.label : ['sold', 'financed'].includes(k) ? m[k] : k === 'net_profit' ? <b>{inr(m[k])}</b> : inr(m[k])}</td>)}</tr>)}
              <tr>{COLS.map(([k], i) => <td key={k} className={(i ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}><b>{k === 'label' ? 'Total' : ['sold', 'financed'].includes(k) ? t[k] : inr(t[k])}</b></td>)}</tr>
            </tbody>
          </table>
        </div>
        <div className="cards" style={{ marginTop: 14 }}>
          <div className="card"><h4>Top selling models</h4>{d.top_models.length ? d.top_models.map((m) => <div className="kv" key={m.make_model}><span>{m.make_model}</span><b>{m.sold} sold</b></div>) : <div className="muted">No sales</div>}</div>
          <div className="card"><h4>Profit by selling mode</h4>{d.by_mode.length ? d.by_mode.map((m) => <div className="kv" key={m.mode}><span>{m.mode} <small className="muted">· {m.sold}</small></span><b>{inr(m.profit)}</b></div>) : <div className="muted">No sales</div>}</div>
          <div className="card"><h4>Average days in stock</h4>{d.days_in_stock.map((x) => <div className="kv" key={x.vehicle_type}><span>{x.vehicle_type}</span><b>{x.avg_days} days</b></div>)}<div className="kv"><span>Over 60 days (in stock now)</span><b className={d.over_60_days ? 'neg' : ''}>{d.over_60_days} vehicles</b></div></div>
        </div>
      </>}
    </>
  );
}
