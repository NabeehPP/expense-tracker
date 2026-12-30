import { CATEGORIES } from '../models/Expense.js';
import { splitBill } from './money.js';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function isRealDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(value);
}

// Builds a safe Expense from the request body. The server does the split maths
// itself, so a wrong or tampered number from the browser is never stored.
// Custom shares: each friend has their own amount, and the rest is yours.
export function splitByShares(totalAmount, shares) {
  const seen = new Set();
  const splits = shares.map((s) => ({
    name: String(s?.name ?? '').trim(),
    amount: Math.round(Number(s?.amount) * 100) / 100,
  }));
  for (const { name, amount } of splits) {
    if (!name || seen.has(name.toLowerCase())) throw new HttpError(400, 'Each friend needs a different name.');
    if (!(amount > 0)) throw new HttpError(400, 'Each friend needs an amount above ₹0.');
    seen.add(name.toLowerCase());
  }
  if (splits.length > 30) throw new HttpError(400, 'You can split with up to 30 friends.');
  const mine = Math.round(totalAmount * 100) - splits.reduce((t, s) => t + Math.round(s.amount * 100), 0);
  if (mine < 0) throw new HttpError(400, "Friends' shares are more than the bill.");
  return { splits, myShare: mine / 100 };
}

export function buildExpense(body = {}) {
  const storeName = String(body.storeName ?? '').trim();
  const date = String(body.date ?? '');
  const totalAmount = Math.round(Number(body.totalAmount) * 100) / 100;

  if (!storeName) throw new HttpError(400, 'Add the store name.');
  if (!isRealDate(date)) throw new HttpError(400, 'Pick a valid date.');
  if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
    throw new HttpError(400, 'The total must be more than ₹0.');
  }

  if (body.isSplit && Array.isArray(body.shares) && body.shares.length) {
    const custom = splitByShares(totalAmount, body.shares);
    return { ...buildExpense({ ...body, isSplit: false, shares: undefined }), isSplit: true, ...custom };
  }

  const seen = new Set();
  const friends = (Array.isArray(body.friends) ? body.friends : [])
    .map((n) => String(n).trim())
    .filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase()));

  const isSplit = Boolean(body.isSplit);
  if (isSplit && friends.length === 0) throw new HttpError(400, "Add at least one friend's name.");
  if (friends.length > 30) throw new HttpError(400, 'You can split with up to 30 friends.');

  const { friendShare, myShare } = splitBill(totalAmount, isSplit ? friends.length : 0);

  const items = (Array.isArray(body.items) ? body.items : [])
    .map((i) => ({ name: String(i?.name ?? '').trim(), price: Number(i?.price) || 0 }))
    .filter((i) => i.name);

  const taxes = (Array.isArray(body.taxes) ? body.taxes : [])
    .map((t) => ({ name: String(t?.name ?? '').trim(), amount: Number(t?.amount) || 0 }))
    .filter((t) => t.name);

  return {
    storeName,
    date,
    category: CATEGORIES.includes(body.category) ? body.category : 'Other',
    totalAmount,
    isSplit,
    myShare,
    splits: isSplit ? friends.map((name) => ({ name, amount: friendShare })) : [],
    items,
    taxes,
  };
}
