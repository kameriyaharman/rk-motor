import { useCallback, useEffect, useRef, useState } from 'react';
import writeXlsxFile from 'write-excel-file';
import { api } from '../api';
import { monthStart, today, dmy } from '../format';
import { useOptions } from './Form';
import { Err, NoteButton } from './ui';

/*
 * Every tab uses this: one-row toolbar (search + From–To + filters + Export + Add New),
 * table with frozen columns, 10/25/50 rows per page, Note → 👁 View.
 * column: { key, label, render(row), r (right align), excel(row) }
 */
export default function ListPage({
  endpoint, columns, frozen = 1, filters = [], boxes, addLabel, onAdd, onRowClick, query = {},
  searchPlaceholder = 'Search…', exportName = 'export', reload = 0, dateRange = true, noteTitle, onNoteEdit, pageSize = 10,
}) {
  const toOpts = useOptions();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState(dateRange === true ? monthStart() : '');
  const [to, setTo] = useState(dateRange === true ? today() : '');
  const [flt, setFlt] = useState({});
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(pageSize);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const t = useRef();

  useEffect(() => { clearTimeout(t.current); t.current = setTimeout(() => { setQ(search); setPage(1); }, 300); }, [search]);

  const params = { search: q, from, to, ...flt, ...query };
  const key = JSON.stringify({ params, page, per, reload });
  const load = useCallback(async () => {
    setLoading(true); setErr('');
    try { setData(await api(endpoint, { query: { ...params, page, per_page: per } })); }
    catch (e) { setErr(e.message); } finally { setLoading(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, endpoint]);
  useEffect(() => { load(); }, [load]);

  const exportXlsx = async () => {
    try {
      const all = await api(endpoint, { query: { ...params, export: 1 } });
      const cols = columns.filter((c) => c.key !== 'note' || true);
      const header = cols.map((c) => ({ value: c.label, fontWeight: 'bold' }));
      const body = all.rows.map((r) => cols.map((c) => {
        let v = c.excel ? c.excel(r) : r[c.key];
        if (v === null || v === undefined) return { value: '' };
        if (typeof v === 'number') return { value: v, type: Number };
        if (/^-?\d+(\.\d+)?$/.test(String(v)) && c.r) return { value: Number(v), type: Number };
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return { value: dmy(v) };
        return { value: String(v) };
      }));
      await writeXlsxFile([header, ...body], { fileName: `${exportName}_${today()}.xlsx`, stickyRowsCount: 1 });
    } catch (e) { setErr(e.message); }
  };

  // frozen column offsets (left) are measured after render
  const tableRef = useRef();
  useEffect(() => {
    const tb = tableRef.current;
    if (!tb) return;
    const ths = tb.querySelectorAll('thead th');
    let left = 0;
    const lefts = [];
    for (let i = 0; i < frozen && i < ths.length; i++) { lefts.push(left); left += ths[i].getBoundingClientRect().width; }
    tb.querySelectorAll('tr').forEach((tr) => {
      [...tr.children].slice(0, frozen).forEach((cell, i) => { cell.style.left = lefts[i] + 'px'; });
    });
  });

  const rows = data?.rows || [];
  const total = data?.total || 0;
  const pages = Math.max(1, Math.ceil(total / per));
  const pageList = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) pageList.push(i);

  return (
    <>
      {boxes && data && boxes(data.summary || {}, data)}
      <div className="toolbar">
        <input className="search" placeholder={'🔍 ' + searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
        {dateRange && (
          <div className="daterange" title="From – To">
            📅<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />→
            <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
          </div>
        )}
        {filters.map((f) => (
          <select key={f.key} value={flt[f.key] || 'All'} onChange={(e) => { setFlt({ ...flt, [f.key]: e.target.value }); setPage(1); }}>
            <option value="All">{f.label}: All</option>
            {toOpts(f.options).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        ))}
        <button className="btn" onClick={exportXlsx}>⬇ Export to Excel</button>
        {onAdd && <button className="btn primary" onClick={onAdd}>＋ {addLabel}</button>}
      </div>
      <Err msg={err} />
      <div className="tablewrap">
        <table className="grid" ref={tableRef}>
          <thead>
            <tr>{columns.map((c, i) => <th key={c.key + i} className={(c.r ? 'r ' : '') + (i < frozen ? 'frozen' + (i === frozen - 1 ? ' last' : '') : '')}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={r.id ?? ri} className={onRowClick ? 'click' : ''} onClick={() => onRowClick && onRowClick(r)}>
                {columns.map((c, i) => (
                  <td key={c.key + i} className={(c.r ? 'r ' : '') + (i < frozen ? 'frozen' + (i === frozen - 1 ? ' last' : '') : '')}>
                    {c.key === 'note'
                      ? <NoteButton note={r.note} title={`Note · ${noteTitle ? noteTitle(r) : ''}`} onEdit={onNoteEdit ? (n) => onNoteEdit(r, n).then(load) : undefined} />
                      : c.render ? c.render(r) : (r[c.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && rows.length === 0 && <div className="empty">No entries for these filters</div>}
        {loading && rows.length === 0 && <div className="empty">Loading…</div>}
      </div>
      <div className="pager">
        <span>Showing {total ? (page - 1) * per + 1 : 0}–{Math.min(page * per, total)} of {total} entries{frozen ? ` · 🔒 first ${frozen} column${frozen > 1 ? 's' : ''} frozen` : ''}</span>
        <span className="pages">
          <select value={per} onChange={(e) => { setPer(Number(e.target.value)); setPage(1); }}>
            {[10, 25, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
          </select>
          <button className="btn small" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
          {pageList.map((p) => <button key={p} className={'btn small' + (p === page ? ' primary' : '')} onClick={() => setPage(p)}>{p}</button>)}
          {pages > page + 2 && <span>… {pages}</span>}
          <button className="btn small" disabled={page >= pages} onClick={() => setPage(page + 1)}>›</button>
        </span>
      </div>
    </>
  );
}
