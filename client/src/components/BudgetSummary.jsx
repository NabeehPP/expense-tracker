import { useState } from 'react';
import { CATEGORIES, CATEGORY_COLORS, monthName, rupees, shiftMonth, sum, today } from '../format.js';

const KEY = 'smart-expense:budget';

// Each account keeps its own budget, even on a shared computer.
function readBudget(key) {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export default function BudgetSummary({ userId, expenses, bills, month, current }) {
  const key = `${KEY}:${userId}`;
  const [budgetText, setBudgetText] = useState(() => readBudget(key));
  const budget = Math.max(0, Number(budgetText) || 0);

  function changeBudget(value) {
    setBudgetText(value);
    try { localStorage.setItem(key, value); } catch { /* private mode: keep it in memory */ }
  }

  const spent = sum(bills, (e) => e.myShare);
  const left = budget - spent;
  const used = budget ? spent / budget : 0;
  const level = used > 0.85 ? 'over' : used > 0.6 ? 'warn' : 'safe';

  const byCategory = CATEGORIES.map((name) => ({
    name,
    total: sum(bills.filter((e) => e.category === name), (e) => e.myShare),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total);

  // Plain-language notes about this month.
  const notes = [];
  const before = shiftMonth(month, -1);
  const beforeSpent = sum(expenses.filter((e) => e.date.startsWith(before)), (e) => e.myShare);
  if (beforeSpent && spent) {
    const diff = Math.round((spent - beforeSpent) * 100) / 100;
    notes.push(diff === 0
      ? `Same as ${monthName(before)}.`
      : `${rupees(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than ${monthName(before)}.`);
  }
  if (month === current && budget && left > 0) {
    const [y, m] = month.split('-').map(Number);
    const days = new Date(y, m, 0).getDate() - Number(today().slice(8)) + 1;
    notes.push(`You can spend ${rupees(Math.floor(left / days))} a day for the next ${days} ${days === 1 ? 'day' : 'days'}.`);
  }
  if (byCategory.length) {
    notes.push(`${byCategory[0].name} is your biggest spend, at ${Math.round((byCategory[0].total / spent) * 100)}%.`);
  }

  // Donut slices as one CSS gradient.
  let at = 0;
  const slices = byCategory.map((c) => {
    const from = at;
    at += (c.total / spent) * 100;
    return `${CATEGORY_COLORS[c.name]} ${from}% ${at}%`;
  });

  return (
    <div className="overview">
      <section className="card summary" aria-label={`Budget for ${monthName(month)}`}>
        <h2>My monthly spend</h2>
        <p className="hero num">{rupees(spent)}</p>
        <div className="meter" role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.min(100, Math.round(used * 100))}>
          <span className={level} style={{ width: `${Math.min(100, used * 100)}%` }} />
        </div>
        <div className="stats">
          <div>
            <h3><label htmlFor="budget">Monthly budget</label></h3>
            <div className="budget-field num">
              <span aria-hidden="true">₹</span>
              <input id="budget" type="number" min="0" inputMode="numeric" placeholder="Set one"
                value={budgetText} onChange={(e) => changeBudget(e.target.value)} />
            </div>
          </div>
          <div>
            <h3>{budget && left < 0 ? 'Over budget by' : 'Remaining'}</h3>
            <p className={`figure num ${budget ? level : ''}`}>{budget ? rupees(Math.abs(left)) : '—'}</p>
          </div>
        </div>
        {notes.length > 0 && <ul className="notes">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </section>

      <section className="card breakdown">
        <h2>Where it went</h2>
        {byCategory.length === 0 ? (
          <p className="empty">Nothing spent in {monthName(month)}.</p>
        ) : (
          <>
            <div className="donut" aria-hidden="true" style={{ background: `conic-gradient(${slices.join(', ')})` }}>
              <span>{bills.length} {bills.length === 1 ? 'bill' : 'bills'}</span>
            </div>
            <ul className="legend">
              {byCategory.map((c) => (
                <li key={c.name}>
                  <i style={{ background: CATEGORY_COLORS[c.name] }} />
                  <span>{c.name}</span>
                  <span className="num">{rupees(c.total)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
