import { TERMS, TERMS_DECLARATION } from '@/lib/terms';

export default function Terms() {
  return (
    <div className="prose" style={{ maxWidth: 860 }}>
      {TERMS.map((s, i) => (
        <div key={s.t}>
          <h2 style={{ fontSize: 22 }}>{i + 1}. {s.t}</h2>
          {s.p.map((x) => <p key={x}>{x}</p>)}
          {s.list && <ul className="list">{s.list.map((x) => <li key={x}>{x}</li>)}</ul>}
          {s.table && <div className="card" style={{ margin: '16px 0', maxWidth: 420 }}><h4>{s.table.title}</h4>{s.table.rows.map(([a, b]) => <p key={a} style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0' }}><span>{a}</span><b>{b}</b></p>)}</div>}
          {s.after && s.after.map((x) => <p key={x}>{x}</p>)}
        </div>
      ))}
      <h2 style={{ fontSize: 22 }}>Special declaration</h2>
      {TERMS_DECLARATION.map((x) => <p key={x}>{x}</p>)}
    </div>
  );
}
