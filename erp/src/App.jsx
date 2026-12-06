import { useEffect, useState } from 'react';
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { api, hasToken, setLogoutHandler, setToken } from './api';
import { AppCtx, Err, Modal } from './components/ui';
import Dashboard from './pages/Dashboard';
import Stock from './pages/Stock';
import Leads from './pages/Leads';
import Purchase from './pages/Purchase';
import Repair from './pages/Repair';
import Sales from './pages/Sales';
import { Finance, NameTransfer, Insurance } from './pages/Services';
import Expenses from './pages/Expenses';
import Accounts from './pages/Accounts';
import Staff from './pages/Staff';
import Attendance from './pages/Attendance';
import Report from './pages/Report';
import Settings from './pages/Settings';
import PrintSale from './pages/PrintSale';
import StaffHome from './pages/StaffHome';

export const NAV = [
  { path: '/', label: 'Dashboard', icon: '▦', el: Dashboard, sub: 'Live from all tabs' },
  { path: '/stock', staff: true, label: 'Stock / Inventory', icon: '🏍', el: Stock, sub: 'Auto-linked with Purchase & Sale' },
  { path: '/leads', staff: true, label: 'Leads', icon: '👥', el: Leads, sub: 'Walk-in, website & social enquiries' },
  { group: 'Transaction' },
  { path: '/purchase', label: 'Purchase', icon: '🛒', el: Purchase, sub: 'Every purchase creates a stock ID' },
  { path: '/repair', staff: true, label: 'Repair', icon: '🔧', el: Repair, sub: 'Paid repairs go into purchase costing' },
  { path: '/sales', staff: true, label: 'Sales', icon: '🏷', el: Sales, sub: 'Type stock ID — the rest fills automatically' },
  { path: '/finance', label: 'Finance', icon: '🏦', el: Finance, sub: 'Auto from finance sales · outside allowed' },
  { path: '/name-transfer', staff: true, label: 'Name Transfer', icon: '🔁', el: NameTransfer, sub: 'Billing comes from the sale' },
  { path: '/insurance', label: 'Insurance', icon: '🛡', el: Insurance, sub: 'Billing comes from the sale' },
  { group: 'Accounts' },
  { path: '/expenses', staff: true, label: 'Expenses', icon: '🧾', el: Expenses, sub: 'Every expense reduces cash / bank' },
  { path: '/accounts', label: 'Accounts', icon: '💰', el: Accounts, sub: 'Cash & bank balances from every tab' },
  { path: '/staff', label: 'Staff & Salary', icon: '👔', el: Staff, sub: 'Salary from attendance' },
  { path: '/attendance', label: 'Staff Attendance', icon: '🗓', el: Attendance, sub: 'Admin · monthly result' },
  { path: '/my-attendance', label: 'My Attendance', icon: '🗓', el: StaffHome, sub: 'Mark today’s joining & leaving time', staffOnly: true },
  { path: '/report', label: 'Profit & Report', icon: '📈', el: Report, sub: 'Custom filter' },
  { group: 'System' },
  { path: '/settings', label: 'Settings', icon: '⚙', el: Settings, sub: 'Business, banks, website, users' },
];

function Login({ onLogin }) {
  const [u, setU] = useState('');
  const [p, setP] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [setup, setSetup] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('setup').then((r) => setSetup(r.needed)).catch(() => {}); }, []);
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      const r = setup ? await api('setup', { method: 'POST', body: { username: u, password: p, name } }) : await api('auth/login', { method: 'POST', body: { username: u, password: p } });
      setToken(r.token); onLogin(r.user);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <form onSubmit={submit}>
        <div className="brand"><img src="./logo.png" alt="BK Motors" className="login-logo" /></div>
        {setup && <div className="ok-msg">First time setup — create the admin login.</div>}
        <Err msg={err} />
        {setup && <div className="field"><label>Your name</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>}
        <div className="field"><label>User ID / Staff ID</label><input autoCapitalize="none" value={u} onChange={(e) => setU(e.target.value)} placeholder="admin or BKM/STF/107" /></div>
        <div className="field"><label>Password</label><input type="password" value={p} onChange={(e) => setP(e.target.value)} /></div>
        <button className="btn primary" disabled={busy}>{busy ? 'Please wait…' : setup ? 'Create admin' : 'Log in'}</button>
      </form>
    </div>
  );
}

function NoteHost() {
  const [n, setN] = useState(null);
  const [edit, setEdit] = useState(null);
  useEffect(() => {
    const h = (e) => { setN(e.detail); setEdit(null); };
    window.addEventListener('bkm-note', h);
    return () => window.removeEventListener('bkm-note', h);
  }, []);
  if (!n) return null;
  const close = () => setN(null);
  return (
    <Modal size="sm" title={'📝 ' + n.title} onClose={close} footer={<>
      {n.onEdit && edit === null && <button className="btn" onClick={() => setEdit(n.note || '')}>Edit note</button>}
      {edit !== null && <button className="btn primary" onClick={async () => { await n.onEdit(edit); close(); }}>Save note</button>}
      <button className="btn" onClick={close}>Close</button>
    </>}>
      {edit === null ? <div className="note-pop">{n.note || <span className="muted">No note</span>}</div>
        : <div className="field"><textarea autoFocus rows={6} value={edit} onChange={(e) => setEdit(e.target.value)} /></div>}
    </Modal>
  );
}

function navFor(role) {
  const admin = role === 'admin';
  const items = NAV.filter((n) => n.group || (admin ? !n.staffOnly : n.staff || n.staffOnly));
  return items.filter((n, i) => !n.group || (items[i + 1] && !items[i + 1].group)); // drop empty group headings
}

function Shell({ user, logout }) {
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(() => { try { return localStorage.getItem('bkm_nav_mini') === '1'; } catch { return false; } });
  const toggleMini = () => setMini((m) => { try { localStorage.setItem('bkm_nav_mini', m ? '0' : '1'); } catch { /* ignore */ } return !m; });
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const nav = navFor(user.role);
  const home = user.role === 'admin' ? '/' : '/stock';
  const cur = nav.find((n) => n.path && (n.path === '/' ? loc.pathname === '/' : loc.pathname.startsWith(n.path)));
  return (
    <div className={'app' + (mini ? ' mini' : '')}>
      <div className={'backdrop' + (open ? ' open' : '')} onClick={() => setOpen(false)} />
      <aside className={'sidebar' + (open ? ' open' : '')}>
        <div className="brand brand-row"><img src="./logo.png" alt="" /><div><b>BK <span>MOTORS</span></b><small>BIKE AND SCOOTY SHOWROOM</small></div></div>
        <button className="nav-collapse" onClick={toggleMini} title={mini ? 'Open menu' : 'Slide menu in'}>{mini ? '»' : '«'}</button>
        <nav className="nav">
          {nav.map((n, i) => n.group ? <h6 key={i}>{n.group.toUpperCase()}</h6>
            : <NavLink key={n.path} to={n.path} end={n.path === '/'} title={n.label}><span>{n.icon}</span><em>{n.label}</em></NavLink>)}
          <h6>&nbsp;</h6>
          <a href="#/" title="Log out" onClick={(e) => { e.preventDefault(); logout(); }}><span>⎋</span><em>Log out</em></a>
        </nav>
      </aside>
      <main className="main">
        <div className="topbar">
          <button className="menu-btn" onClick={() => setOpen(true)} aria-label="Menu">☰</button>
          <button className="menu-btn desk" onClick={toggleMini} aria-label="Slide menu">☰</button>
          <h1>{cur?.label || 'Print'}<small>{cur?.sub}</small></h1>
          <span className="userchip">🔔 {user.name} · {user.role.toUpperCase()}</span>
        </div>
        <div className="content">
          <Routes>
            {nav.filter((n) => n.path).map((n) => <Route key={n.path} path={n.path} element={<n.el embedded />} />)}
            <Route path="/print/:id" element={<PrintSale />} />
            <Route path="*" element={<Navigate to={home} />} />
          </Routes>
        </div>
      </main>
      <NoteHost />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [meta, setMeta] = useState(null);
  const [ready, setReady] = useState(!hasToken());
  const [err, setErr] = useState('');

  const logout = () => { api('auth/logout', { method: 'POST' }).catch(() => {}); setToken(null); setUser(null); setMeta(null); };
  useEffect(() => { setLogoutHandler(() => { setUser(null); setMeta(null); }); }, []);
  useEffect(() => {
    if (!hasToken()) return;
    api('auth/me').then((r) => setUser(r.user)).catch((e) => setErr(e.message)).finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (user) api('meta').then(setMeta).catch((e) => setErr(e.message));
  }, [user]);

  if (!ready) return <div className="login"><div className="muted">Loading…</div></div>;
  if (!user) return <><Login onLogin={setUser} />{err && <div className="err" style={{ position: 'fixed', bottom: 10, left: 10 }}>{err}</div>}</>;
  if (!meta) return <div className="login">{err ? <div className="err">{err} <button className="btn small" onClick={() => location.reload()}>Retry</button></div> : <div className="muted">Loading…</div>}</div>;
  const reloadMeta = () => api('meta').then(setMeta);
  return (
    <AppCtx.Provider value={{ user, meta, reloadMeta, logout }}>
      <HashRouter>
        {['admin', 'staff'].includes(user.role) ? <Shell user={user} logout={logout} /> : <StaffHome />}
      </HashRouter>
    </AppCtx.Provider>
  );
}
