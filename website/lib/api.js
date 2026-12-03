export const API_URL = (process.env.NEXT_PUBLIC_API_URL || '/api').replace(/\/$/, '');

export async function get(path, query) {
  const u = new URL(API_URL + '/' + path, typeof window !== 'undefined' ? window.location.href : 'http://localhost');
  if (query) Object.entries(query).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && u.searchParams.set(k, v));
  const r = await fetch(u);
  const d = await r.json().catch(() => ({ error: 'Server error' }));
  if (!r.ok) throw new Error(d.error || 'Something went wrong');
  return d;
}

export async function post(path, data) {
  const isForm = typeof FormData !== 'undefined' && data instanceof FormData;
  const r = await fetch(API_URL + '/' + path, { method: 'POST', body: isForm ? data : JSON.stringify(data), headers: isForm ? {} : { 'Content-Type': 'application/json' } });
  const d = await r.json().catch(() => ({ error: 'Server error' }));
  if (!r.ok) throw new Error(d.error || 'Something went wrong');
  return d;
}

export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const km = (n) => (n === null || n === undefined ? '—' : Number(n).toLocaleString('en-IN') + ' km');
export const ownerTxt = (n) => (n ? ['', '1st', '2nd', '3rd', '4th'][n] || n + 'th' : '—') + ' owner';

// Flat-rate style EMI used only as an indication; final rate is the lender's.
export function emi(loan, months, ratePct) {
  const r = (Number(ratePct) || 18) / 1200;
  if (loan <= 0 || months <= 0) return 0;
  return Math.round((loan * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
}
