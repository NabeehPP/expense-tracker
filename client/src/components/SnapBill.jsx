import { useState } from 'react';
import { today } from '../format.js';
import MonthPicker from './MonthPicker.jsx';
import BudgetSummary from './BudgetSummary.jsx';
import Scanner from './Scanner.jsx';
import Ledger from './Ledger.jsx';

export default function SnapBill({ userId, expenses, loading, onSaved, onDelete, onSplit }) {
  // null means "this month", so the view moves on by itself on the 1st.
  const [picked, setPicked] = useState(null);
  const current = today().slice(0, 7);
  const month = picked ?? current;
  const showMonth = (m) => setPicked(m === current ? null : m);
  const bills = expenses.filter((e) => e.date.startsWith(month));
  // Friend names used before, newest first, offered as one-tap buttons.
  const recent = [...new Map(expenses.flatMap((e) => e.splits).map((s) => [s.name.toLowerCase(), s.name])).values()];

  function saved(bill) {
    onSaved(bill);
    showMonth(bill.date.slice(0, 7)); // jump to where the new bill landed
  }

  return (
    <>
      <MonthPicker month={month} current={current} onMonth={showMonth} />
      <BudgetSummary userId={userId} expenses={expenses} bills={bills} month={month} current={current} />
      <div className="columns">
        <Scanner recent={recent} onSaved={saved} />
        <Ledger bills={bills} month={month} loading={loading} onDelete={onDelete} recent={recent} onSplit={onSplit} />
      </div>
    </>
  );
}
