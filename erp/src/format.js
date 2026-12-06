export const inr = (n, { blank = '—' } = {}) => {
  if (n === null || n === undefined || n === '') return blank;
  const v = Number(n);
  if (Number.isNaN(v)) return blank;
  return (v < 0 ? '−₹' : '₹') + Math.abs(Math.round(v)).toLocaleString('en-IN');
};
export const num = (n) => (n === null || n === undefined || n === '' ? '—' : Number(n).toLocaleString('en-IN'));
export const dmy = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('-') : '—');
export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const monthStart = () => today().slice(0, 8) + '01';
export const toNum = (v) => (v === '' || v === null || v === undefined ? 0 : Number(String(v).replace(/[,₹\s]/g, '')) || 0);

// Indian number words for invoices: 64000 → "Sixty Four Thousand Rupees Only"
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const three = (n) => (n >= 100 ? ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + two(n % 100) : '') : two(n));
export function inWords(amount) {
  let n = Math.round(Number(amount) || 0);
  if (n === 0) return 'Zero Rupees Only';
  const parts = [];
  const crore = Math.floor(n / 10000000); n %= 10000000;
  const lakh = Math.floor(n / 100000); n %= 100000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(three(crore) + ' Crore');
  if (lakh) parts.push(two(lakh) + ' Lakh');
  if (thousand) parts.push(two(thousand) + ' Thousand');
  if (n) parts.push(three(n));
  return parts.join(' ') + ' Rupees Only';
}

// BK Motors EMI method: (loan + processing % + flat body insurance) + flat yearly interest, ÷ months, rounded up.
/** CSS class for a highlighted profit figure. */
export const profitCls = (n) => 'hl ' + (Number(n) < 0 ? 'hl-loss' : 'hl-profit');

export function bkEmi(loan, months, e = {}) {
  const proc = Number(e.processing ?? 6), ins = Number(e.insurance ?? 1200), rate = Number(e.rate ?? 14);
  loan = Math.max(0, Math.round(Number(loan) || 0)); months = Number(months) || 0;
  if (!loan || !months) return { emi: 0, total: 0, financed: 0, interest: 0, processing: 0, insurance: ins };
  const processing = Math.round(loan * proc / 100), financed = loan + processing + ins;
  const interest = Math.round(financed * rate / 100 * months / 12), total = financed + interest;
  return { emi: Math.ceil(total / months), total, financed, interest, processing, insurance: ins };
}
