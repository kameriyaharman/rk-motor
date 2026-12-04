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

// BK Motors EMI method:
//   amount financed = loan + processing fee (% of loan) + body insurance (flat)
//   interest        = amount financed × yearly flat rate × years
//   EMI             = (amount financed + interest) ÷ months   (rounded up)
export function bkEmi(loan, months, s = {}) {
  const proc = Number(s.emi_processing ?? 6), ins = Number(s.emi_insurance ?? 1800), rate = Number(s.emi_rate ?? 14);
  loan = Math.max(0, Math.round(Number(loan) || 0));
  if (!loan || !months) return { loan, processing: 0, insurance: 0, financed: 0, interest: 0, total: 0, emi: 0, proc, rate, years: months / 12 };
  const processing = Math.round(loan * proc / 100);
  const financed = loan + processing + ins;
  const interest = Math.round(financed * rate / 100 * months / 12);
  const total = financed + interest;
  return { loan, processing, insurance: ins, financed, interest, total, emi: Math.ceil(total / months), proc, rate, years: months / 12 };
}
