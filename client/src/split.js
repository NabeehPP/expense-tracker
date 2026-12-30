// Works out who pays what, in paise so the shares always add up to the bill.
// `fixed` holds amounts typed by hand, keyed by 'me' or a lower-case name.
// Everyone else shares what is left equally.
export function computeSplit(total, names, fixed = {}) {
  const people = [{ key: 'me', name: 'My share' }, ...names.map((name) => ({ key: name.toLowerCase(), name }))];
  const paise = (v) => Math.round((Number(v) || 0) * 100);
  const isFixed = (p) => fixed[p.key] !== undefined && fixed[p.key] !== '';
  const open = people.filter((p) => !isFixed(p));
  const left = paise(total) - people.filter(isFixed).reduce((t, p) => t + paise(fixed[p.key]), 0);
  const each = open.length ? Math.floor(Math.max(0, left) / open.length) : 0;

  const rows = people.map((p) => ({ ...p, fixed: isFixed(p), paise: isFixed(p) ? paise(fixed[p.key]) : each }));
  // Spare paise go to you, or to the first open person if your amount is fixed.
  if (open.length && left > 0) rows.find((r) => !r.fixed).paise += left - each * open.length;

  const gap = paise(total) - rows.reduce((t, r) => t + r.paise, 0);
  let error = '';
  if (rows.some((r) => r.paise < 0)) error = 'Amounts cannot be negative.';
  else if (gap < 0) error = `The shares are ₹${-gap / 100} more than the bill.`;
  else if (gap > 0) error = `₹${gap / 100} of the bill is not assigned yet.`;
  else if (rows.slice(1).some((r) => r.paise === 0)) error = 'Give each friend more than ₹0, or remove their name.';

  return { rows: rows.map(({ paise: p, ...r }) => ({ ...r, amount: p / 100 })), error };
}
