import { createContext, useContext, useEffect } from 'react';

export const AppCtx = createContext({ user: null, meta: null });
export const useApp = () => useContext(AppCtx);

export function Modal({ title, onClose, children, footer, size }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={'modal ' + (size || '')}>
        <div className="modal-h"><h3>{title}</h3><button className="x" onClick={onClose} aria-label="Close">✕</button></div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

export function Boxes({ items }) {
  return (
    <div className="boxes">
      {items.filter(Boolean).map((b, i) => (
        <div className="box" key={i}>
          <div className="lbl"><span>{b.icon}</span>{b.label}</div>
          <div className="val" title={String(b.value)}>{b.value}</div>
          {b.sub && <div className="sub">{b.sub}</div>}
        </div>
      ))}
    </div>
  );
}

const PILL = {
  green: ['Ready to sell', 'Completed', 'Paid', 'Sold', 'P', 'Available', 'Clear'],
  amber: ['In repair', 'Pending', 'Due', 'Booked', 'Submitted', 'In process', 'Need follow-up', 'Negotiation', 'Visit showroom', 'TO payment due', 'HD', 'Hold', 'Challan'],
  red: ['Unserviceable', 'Lost', 'Not interested', 'Purchased from other dealership', 'A'],
  blue: ['New'],
};
export function Pill({ v }) {
  if (!v) return <span className="muted">—</span>;
  const c = Object.keys(PILL).find((k) => PILL[k].includes(v)) || '';
  return <span className={'pill ' + c}>{v}</span>;
}

export function NoteButton({ note, title, onEdit }) {
  return (
    <button className="btn small ghost" disabled={!note && !onEdit} onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('bkm-note', { detail: { note, title, onEdit } })); }}>
      👁 View
    </button>
  );
}

export function Err({ msg }) { return msg ? <div className="err">{msg}</div> : null; }
