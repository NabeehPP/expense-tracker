import { shiftMonth } from '../format.js';

export default function MonthPicker({ month, current, onMonth }) {
  return (
    <div className="month-switch" role="group" aria-label="Choose a month">
      <button className="secondary" aria-label="Previous month" onClick={() => onMonth(shiftMonth(month, -1))}>‹</button>
      <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && onMonth(e.target.value)} />
      <button className="secondary" aria-label="Next month" onClick={() => onMonth(shiftMonth(month, 1))}>›</button>
      {month !== current && <button className="link" onClick={() => onMonth(current)}>This month</button>}
    </div>
  );
}
