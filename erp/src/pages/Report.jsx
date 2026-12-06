import { useEffect, useState } from 'react';
import writeXlsxFile from 'write-excel-file';
import { api } from '../api';
import { Boxes, Err, useApp } from '../components/ui';
import { inr, today, dmy, monthStart, profitCls } from '../format';

const sixMonthsAgo = () => { const d = new Date(); d.setMonth(d.getMonth() - 5, 1); return d.toISOString().slice(0, 8) + '01'; };
const COLS = [
  ['label', 'Month'], ['sold', 'Vehicles sold'], ['financed', 'Of which finance'], ['purchase', 'Purchase (month)'], ['revenue', 'Sale revenue'],
  ['sale_profit', 'Vehicle sale profit'], ['finance_profit', 'Finance profit'], ['insurance_profit', 'Insurance profit'], ['nt_profit', 'Name transfer profit'],
  ['expenses', 'Expenses'], ['salaries', 'Salaries'], ['net_profit', 'Net profit'],
];

function MonthlyReport({ typeSelect }) {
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
        {typeSelect}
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
              {d.months.map((m) => <tr key={m.month}>{COLS.map(([k], i) => <td key={k} className={(i ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}>{k === 'label' ? m.label : ['sold', 'financed'].includes(k) ? m[k] : /profit/.test(k) ? <span className={profitCls(m[k])}>{inr(m[k])}</span> : inr(m[k])}</td>)}</tr>)}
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

/* ---------- Book reports ---------- */
const money = (k, label) => ({ k, label, money: true });
const TABLES = {
  'vehicle-profit': { title: 'Vehicle-wise (bill-wise) profit', cols: [{ k: 'invoice_no', label: 'Invoice' }, { k: 'sale_date', label: 'Sale date', date: true }, { k: 'stock_code', label: 'Stock ID' }, { k: 'vehicle', label: 'Vehicle' }, { k: 'reg_number', label: 'Reg no' }, { k: 'customer', label: 'Customer' }, { k: 'days_in_stock', label: 'Days in stock', num: true },
    money('costing', 'Purchase costing'), money('sale_value', 'Sale value'), money('sale_profit', 'Vehicle sale profit'), money('finance_profit', 'Finance profit'), money('nt_profit', 'NT profit'), money('insurance_profit', 'Insurance profit'), money('total_profit', 'Total profit')] },
  sales: { title: 'Sale report', cols: [{ k: 'invoice_no', label: 'Invoice' }, { k: 'sale_date', label: 'Date', date: true }, { k: 'stock_code', label: 'Stock ID' }, { k: 'vehicle', label: 'Vehicle' }, { k: 'reg_number', label: 'Reg no' }, { k: 'customer', label: 'Customer' }, { k: 'phone', label: 'Phone' }, { k: 'mode', label: 'Mode' },
    money('receivable', 'Total receivable'), money('received', 'Received'), money('financed', 'Financed'), money('due', 'Payment due'), money('profit', 'Vehicle sale profit')] },
  purchases: { title: 'Purchase report', cols: [{ k: 'stock_code', label: 'Stock ID' }, { k: 'purchase_date', label: 'Date', date: true }, { k: 'vehicle', label: 'Vehicle' }, { k: 'reg_number', label: 'Reg no' }, { k: 'seller', label: 'Seller' }, { k: 'phone', label: 'Phone' },
    money('price', 'Vehicle price'), money('costing', 'Total costing'), money('paid', 'Paid'), money('due', 'Due to seller'), money('challan_due', 'Unpaid challan'), { k: 'status', label: 'Status' }] },
  parties: { title: 'All parties report (party-wise profit & dues)', cols: [{ k: 'name', label: 'Party name' }, { k: 'phone', label: 'Phone' }, { k: 'bought', label: 'Vehicles bought', num: true }, money('sale_amount', 'Sale amount'), money('receivable_due', 'To receive (due)'), money('profit', 'Vehicle sale profit'),
    { k: 'sold_to_us', label: 'Vehicles sold to us', num: true }, money('purchase_amount', 'Purchase amount'), money('payable_due', 'To pay (due)')] },
  daybook: { title: 'Day book (all transactions)', cols: [{ k: 'entry_date', label: 'Date', date: true }, { k: 'account', label: 'Cash / bank' }, { k: 'ref', label: 'Ref' }, { k: 'purpose', label: 'Purpose' }, { k: 'source', label: 'From tab' },
    { k: 'in', label: 'Money in', money: true, get: (r) => (r.direction === 'in' ? r.amount : 0) }, { k: 'out', label: 'Money out', money: true, get: (r) => (r.direction === 'out' ? r.amount : 0) }] },
};
const TYPES = [
  ['monthly', 'Monthly profit summary'], ['vehicle-profit', 'Vehicle-wise profit (bill wise)'], ['pnl', 'Profit & Loss'], ['balance-sheet', 'Balance sheet'],
  ['sales', 'Sale report'], ['purchases', 'Purchase report'], ['daybook', 'Day book / all transactions'], ['cashflow', 'Cash flow'], ['parties', 'All parties / party-wise profit'], ['party', 'Party statement (one party)'],
];

function cell(c, r) {
  const v = c.get ? c.get(r) : r[c.k];
  if (c.money && /profit/.test(c.k)) return <span className={profitCls(v)}>{inr(v)}</span>;
  if (c.money && /costing/.test(c.k)) return <span className="hl hl-cost">{inr(v)}</span>;
  if (c.money) return inr(v);
  if (c.date) return dmy(v);
  return v ?? '—';
}

function PrintHead({ title, sub }) {
  const { meta } = useApp();
  return (
    <div className="print-only rep-head">
      <b>{meta.business?.business_name || 'BK Motors'}</b>
      <div>{meta.business?.address}</div>
      <h3>{title}</h3>
      <div className="muted">{sub}</div>
    </div>
  );
}

function TableReport({ type, from, to }) {
  const def = TABLES[type];
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { setD(null); api(`reports/${type}`, { query: { from, to } }).then(setD).catch((e) => setErr(e.message)); }, [type, from, to]);
  const exportX = () => writeXlsxFile([
    def.cols.map((c) => ({ value: c.label, fontWeight: 'bold' })),
    ...d.rows.map((r) => def.cols.map((c) => { const v = c.get ? c.get(r) : r[c.k]; return c.money || c.num ? { value: Number(v) || 0, type: Number } : { value: c.date ? dmy(v) : String(v ?? '') }; })),
  ], { fileName: `${type}_${from}_${to}.xlsx` });
  const tot = (c) => (c.get ? d.rows.reduce((a, r) => a + Number(c.get(r) || 0), 0) : d.totals[c.k]);
  return (
    <>
      <Err msg={err} />
      <PrintHead title={def.title} sub={`${dmy(from)} to ${dmy(to)}`} />
      {d && <>
        <div className="no-print" style={{ marginBottom: 8 }}><button className="btn small" onClick={exportX}>⬇ Excel</button> <span className="muted">{d.rows.length} entries</span>
          {type === 'daybook' && <span className="muted"> · Opening {inr(d.totals.opening)} · In {inr(d.totals.in)} · Out {inr(d.totals.out)} · Closing <b>{inr(d.totals.closing)}</b></span>}</div>
        <div className="tablewrap rep-table">
          <table className="grid">
            <thead><tr>{def.cols.map((c, i) => <th key={c.k} className={(c.money || c.num ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}>{c.label}</th>)}</tr></thead>
            <tbody>
              {d.rows.map((r, ri) => <tr key={ri}>{def.cols.map((c, i) => <td key={c.k} className={(c.money || c.num ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}>{cell(c, r)}</td>)}</tr>)}
              <tr className="rep-total">{def.cols.map((c, i) => <td key={c.k} className={(c.money ? 'r ' : '') + (i === 0 ? 'frozen last' : '')}><b>{i === 0 ? 'Total' : c.money ? inr(tot(c)) : ''}</b></td>)}</tr>
            </tbody>
          </table>
          {!d.rows.length && <div className="empty">No entries in these dates</div>}
        </div>
      </>}
    </>
  );
}

function Statement({ rows, total, totalLabel }) {
  return (
    <div className="stmt">
      {rows.map((r, i) => <div key={i} className={'kv' + (r.bold ? ' total' : '')}><span>{r.head}</span><span className={r.amount < 0 ? 'neg' : ''}>{inr(r.amount)}</span></div>)}
      {totalLabel && <div className="kv total grand"><span>{totalLabel}</span><span>{inr(total)}</span></div>}
    </div>
  );
}

function PnL({ from, to }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('reports/pnl', { query: { from, to } }).then(setD).catch((e) => setErr(e.message)); }, [from, to]);
  return (
    <>
      <Err msg={err} />
      <PrintHead title="Profit & Loss statement" sub={`${dmy(from)} to ${dmy(to)}`} />
      {d && <div className="cards">
        <div className="card"><h4>Income</h4><Statement rows={d.income} total={d.gross} totalLabel="Gross profit" /></div>
        <div className="card"><h4>Expenses</h4><Statement rows={d.expenses} total={d.total_expenses} totalLabel="Total expenses" /></div>
        <div className="card"><h4>Result</h4>
          <div className="kv"><span>Gross profit</span><span>{inr(d.gross)}</span></div>
          <div className="kv"><span>Less: total expenses</span><span>{inr(-d.total_expenses)}</span></div>
          <div className="kv total grand"><span>Net profit</span><span className={d.net_profit < 0 ? 'neg' : 'pos'}>{inr(d.net_profit)}</span></div>
          <div className="kv"><span className="muted">Dividend / owner withdrawal (not an expense)</span><span>{inr(d.dividend)}</span></div>
        </div>
      </div>}
    </>
  );
}

function BalanceSheet({ asOn }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('reports/balance-sheet', { query: { as_on: asOn } }).then(setD).catch((e) => setErr(e.message)); }, [asOn]);
  const side = (groups) => groups.map((g) => (
    <div key={g.group} className="bs-group"><div className="bs-gh">{g.group}</div>
      {g.items.length ? g.items.map((it) => <div className="kv" key={it.head}><span>{it.head}</span><span className={it.amount < 0 ? 'neg' : ''}>{inr(it.amount)}</span></div>) : <div className="muted">—</div>}
    </div>
  ));
  return (
    <>
      <Err msg={err} />
      <PrintHead title={`Balance sheet as on ${dmy(asOn)}`} sub="" />
      {d && <div className="bs">
        <div className="card"><h4>Liabilities & capital</h4>{side(d.liabilities)}<div className="kv total grand"><span>Total liabilities</span><span>{inr(d.total_liabilities)}</span></div></div>
        <div className="card"><h4>Assets</h4>{side(d.assets)}<div className="kv total grand"><span>Total assets</span><span>{inr(d.total_assets)}</span></div></div>
      </div>}
      <p className="muted no-print" style={{ fontSize: 12 }}>Stock is valued at purchase costing (price + brokerage + transport + other + paid repairs). The difference line balances items the ERP does not track as dues (e.g. pending agent payments).</p>
    </>
  );
}

function CashFlow({ from, to }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('reports/cashflow', { query: { from, to } }).then(setD).catch((e) => setErr(e.message)); }, [from, to]);
  const SRC = { purchase: 'Vehicle purchase', purchase_payment: 'Purchase due / challan', repair: 'Repair', sale: 'Sales', sale_payment: 'Sale balance payments', finance: 'Finance disbursement', nt: 'Name transfer', insurance: 'Insurance', expense: 'Expenses', salary: 'Salary', manual: 'Manual cash / balance' };
  return (
    <>
      <Err msg={err} />
      <PrintHead title="Cash flow" sub={`${dmy(from)} to ${dmy(to)}`} />
      {d && <>
        <div className="tablewrap rep-table"><table className="grid">
          <thead><tr><th className="frozen last">Cash / bank</th><th className="r">Opening</th><th className="r">Money in</th><th className="r">Money out</th><th className="r">Closing</th></tr></thead>
          <tbody>
            {d.accounts.map((a) => <tr key={a.name}><td className="frozen last">{a.type === 'cash' ? '💵' : '🏛'} {a.name}</td><td className="r">{inr(a.opening)}</td><td className="r pos">{inr(a.in)}</td><td className="r neg">{inr(a.out)}</td><td className="r"><b>{inr(a.closing)}</b></td></tr>)}
            <tr className="rep-total"><td className="frozen last"><b>Total</b></td><td className="r"><b>{inr(d.totals.opening)}</b></td><td className="r"><b>{inr(d.totals.in)}</b></td><td className="r"><b>{inr(d.totals.out)}</b></td><td className="r"><b>{inr(d.totals.closing)}</b></td></tr>
          </tbody>
        </table></div>
        <div className="cards" style={{ marginTop: 14 }}>
          <div className="card"><h4>Money in — from</h4>{d.by_source.filter((x) => x.direction === 'in').map((x) => <div className="kv" key={x.source}><span>{SRC[x.source] || x.source}</span><span>{inr(x.amount)}</span></div>)}</div>
          <div className="card"><h4>Money out — for</h4>{d.by_source.filter((x) => x.direction === 'out').map((x) => <div className="kv" key={x.source}><span>{SRC[x.source] || x.source}</span><span>{inr(x.amount)}</span></div>)}</div>
        </div>
      </>}
    </>
  );
}

function Party() {
  const [q, setQ] = useState('');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { const t = setTimeout(() => api('reports/party', { query: { q } }).then(setD).catch((e) => setErr(e.message)), 300); return () => clearTimeout(t); }, [q]);
  return (
    <>
      <div className="toolbar no-print"><input className="search" autoFocus placeholder="🔍 Customer / seller name or phone (min 3 letters)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Err msg={err} />
      <PrintHead title={`Party statement · ${q}`} sub={dmy(today())} />
      {d && <div className="cards">
        <div className="card"><h4>As customer (sales)</h4>{d.sales.length ? d.sales.map((s) => <div key={s.invoice_no} className="kv"><span>{dmy(s.date)} · {s.invoice_no} · {s.stock_code} · {s.vehicle}<br /><small className="muted">{s.name} · {s.phone}</small></span><span>{inr(s.amount)}<br /><small className={s.due > 0 ? 'neg' : 'pos'}>due {inr(s.due)}</small></span></div>) : <div className="muted">No sales</div>}
          {d.payments.length > 0 && <><div className="section-t">Balance payments</div>{d.payments.map((p, i) => <div key={i} className="kv"><span>{dmy(p.pay_date)} · {p.stock_code} · {p.account}</span><span>{inr(p.amount)}</span></div>)}</>}
        </div>
        <div className="card"><h4>As seller (purchases)</h4>{d.purchases.length ? d.purchases.map((v) => <div key={v.stock_code} className="kv"><span>{dmy(v.date)} · {v.stock_code} · {v.vehicle}<br /><small className="muted">{v.name} · {v.phone}</small></span><span>{inr(v.amount)}<br /><small className={v.due > 0 ? 'neg' : 'pos'}>due {inr(v.due)}</small></span></div>) : <div className="muted">No purchases</div>}</div>
      </div>}
    </>
  );
}

export default function Report() {
  const [type, setType] = useState('monthly');
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [asOn, setAsOn] = useState(today());
  const typeSelect = <select value={type} onChange={(e) => setType(e.target.value)} className="rep-type">{TYPES.map(([v, l]) => <option key={v} value={v}>Report: {l}</option>)}</select>;
  if (type === 'monthly') return <div className="rep-print"><PrintHead title="Monthly profit summary" sub="" /><MonthlyReport typeSelect={typeSelect} /></div>;
  return (
    <div className="rep-print">
      <div className="toolbar no-print">
        {typeSelect}
        {type === 'balance-sheet' ? <div className="daterange">As on 📅<input type="date" value={asOn} onChange={(e) => setAsOn(e.target.value)} /></div>
          : type !== 'party' && <div className="daterange">📅<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />→<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>}
        <button className="btn primary" onClick={() => window.print()}>⬇ Download PDF</button>
      </div>
      {TABLES[type] && <TableReport type={type} from={from} to={to} />}
      {type === 'pnl' && <PnL from={from} to={to} />}
      {type === 'balance-sheet' && <BalanceSheet asOn={asOn} />}
      {type === 'cashflow' && <CashFlow from={from} to={to} />}
      {type === 'party' && <Party />}
    </div>
  );
}
