export const CATEGORIES = ['Food', 'Travel', 'Academics', 'Shopping', 'Entertainment', 'Other'];

const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const paise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ₹1,23,456 for round amounts, ₹33.34 when there are paise.
export function rupees(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return `${v < 0 ? '−' : ''}₹${(Number.isInteger(v) ? whole : paise).format(Math.abs(v))}`;
}

// Add money in paise to avoid 0.1 + 0.2 = 0.30000000000000004.
export const sum = (list, pick) => list.reduce((t, x) => t + Math.round(pick(x) * 100), 0) / 100;

// Same rule as the server (server/utils/money.js).
export function splitBill(total, friendCount) {
  const totalPaise = Math.round(total * 100);
  const friendPaise = Math.floor(totalPaise / (friendCount + 1));
  return { friendShare: friendPaise / 100, myShare: (totalPaise - friendPaise * friendCount) / 100 };
}

export function parseFriends(text) {
  const seen = new Set();
  return text
    .split(',')
    .map((n) => n.trim())
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));
}

export function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function shortDate(iso) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year });
}

// month is "YYYY-MM"; step is -1 for the month before, 1 for the month after.
export function shiftMonth(month, step) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + step, 1)).toISOString().slice(0, 7);
}

export const monthName = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

export const CATEGORY_COLORS = {
  Food: '#a4622f', Travel: '#3f6e96', Academics: '#6c5a93',
  Shopping: '#a84d6c', Entertainment: '#2f7d77', Other: '#8a847c',
};

// Spreadsheet-safe CSV: a leading = + - @ would otherwise run as a formula.
export function toCsv(bills) {
  const cell = (v) => {
    const s = String(v);
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const rows = [['Date', 'Store', 'Category', 'Total', 'My share', 'Split with']].concat(
    bills.map((b) => [b.date, b.storeName, b.category, b.totalAmount, b.myShare, b.splits.map((s) => s.name).join(', ')]),
  );
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`;
}

export function reminderText(friend) {
  const lines = friend.shares.map((s) => `• ${s.bill.storeName}, ${shortDate(s.bill.date)}: ${rupees(s.amount)}`);
  return `Hi ${friend.name}, a friendly reminder: ${rupees(friend.total)} is pending.\n${lines.join('\n')}`;
}
