import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Boxes, Err, Pill } from '../components/ui';
import { inr, dmy, profitCls } from '../format';

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('dashboard').then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <Err msg={err} />;
  if (!d) return <div className="muted">Loading…</div>;
  const b = d.boxes, m = d.month;
  const max = Math.max(1, ...d.graph.map((g) => Math.abs(g.profit)));
  return (
    <>
      <Boxes items={[
        { icon: '🏍', label: 'Total stock count', value: b.stock_count, sub: 'vehicles' },
        { icon: '💼', label: 'Total stock value', value: inr(b.stock_value), sub: 'at cost' },
        { icon: '⚖', label: 'Average stock value', value: inr(b.avg_stock_value), sub: 'value ÷ count' },
        { icon: '📈', label: 'This month total profit', value: inr(b.month_profit), sub: 'sale+fin+ins+NT − exp − salary' },
        { icon: '🏦', label: 'Total usable fund', value: inr(b.usable_fund), sub: 'cash + all bank' },
        { icon: '💵', label: 'Total cash in hand', value: inr(b.cash) },
        { icon: '🏛', label: 'Total balance in account', value: inr(b.bank), sub: `${b.bank_count} banks` },
        { icon: '🧮', label: 'Avg profit per vehicle', value: inr(b.avg_profit_per_vehicle), sub: `${b.sold_this_month} sold · sale profit only` },
        { icon: '👥', label: 'New lead', value: b.new_leads, sub: 'this month' },
        { icon: '🔁', label: 'Name transfer pending', value: b.nt_pending, sub: 'all pending' },
        { icon: '⏳', label: 'Payment needs to collect', value: inr(b.to_collect), sub: 'all dues' },
        { icon: '🏦', label: 'Pending disbursement', value: inr(b.pending_disbursement), sub: 'all pending' },
      ]} />
      <div className="cards">
        <div className="card" style={{ gridColumn: 'span 2', minWidth: 0 }}>
          <h4>Last six month profit</h4>
          <div className="bars">
            {d.graph.map((g) => (
              <div className="b" key={g.month}>
                <em>{inr(g.profit)}</em>
                <i className={g.profit < 0 ? 'neg' : ''} style={{ height: `${Math.max(3, (Math.abs(g.profit) / max) * 150)}px` }} />
                {g.label}
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h4>This month profit split</h4>
          <div className="kv"><span>Vehicle sale profit</span><span className={profitCls(m.sale_profit)}>{inr(m.sale_profit)}</span></div>
          <div className="kv"><span>Finance profit</span><span className={profitCls(m.finance_profit)}>{inr(m.finance_profit)}</span></div>
          <div className="kv"><span>Insurance profit</span><span className={profitCls(m.insurance_profit)}>{inr(m.insurance_profit)}</span></div>
          <div className="kv"><span>Name transfer profit</span><span className={profitCls(m.nt_profit)}>{inr(m.nt_profit)}</span></div>
          <div className="kv"><span>Expenses</span><b className="neg">− {inr(m.expenses)}</b></div>
          <div className="kv"><span>Salaries paid</span><b className="neg">− {inr(m.salaries)}</b></div>
          <div className="kv total"><span>Total profit</span><span className={profitCls(m.net_profit)}>{inr(m.net_profit)}</span></div>
        </div>
        <div className="card">
          <h4>Payment needs to collect <Link to="/sales" className="muted" style={{ float: 'right', fontSize: 12 }}>Sales →</Link></h4>
          {d.dues.length ? d.dues.map((x) => <div className="kv" key={x.id}><span>{x.customer_name} <small className="muted">{x.stock_code}</small></span><span><b>{inr(x.due)}</b> <small className="muted">{dmy(x.next_payment_date)}</small></span></div>)
            : <div className="muted">Nothing due 🎉</div>}
        </div>
        <div className="card">
          <h4>Pending disbursement <Link to="/finance" className="muted" style={{ float: 'right', fontSize: 12 }}>Finance →</Link></h4>
          {d.pending_disbursements.length ? d.pending_disbursements.map((x) => <div className="kv" key={x.id}><span>{x.partner} · {x.stock_code}</span><b>{inr(x.financed_amount)}</b></div>)
            : <div className="muted">None pending</div>}
        </div>
        <div className="card">
          <h4>Name transfer pending <Link to="/name-transfer" className="muted" style={{ float: 'right', fontSize: 12 }}>NT →</Link></h4>
          {d.nt_pending.length ? d.nt_pending.map((x) => <div className="kv" key={x.id}><span>{x.stock_code} · {x.customer}</span><Pill v={x.to_status} /></div>)
            : <div className="muted">None pending</div>}
        </div>
      </div>
    </>
  );
}
