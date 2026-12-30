import { rupees } from '../format.js';
import { parseFriends } from '../format.js';

export default function SplitEditor({ total, friendText, setFriendText, rows, fixed, setFixed, paid = [], recent = [] }) {
  const typed = parseFriends(friendText);
  const used = new Set([...typed, ...paid.map((p) => p.name)].map((n) => n.toLowerCase()));
  const suggestions = recent.filter((n) => !used.has(n.toLowerCase())).slice(0, 6);
  const paidKeys = new Set(paid.map((p) => p.name.toLowerCase()));

  return (
    <div className="split-editor">
      <label className="field">Friends' names, separated by commas
        <input placeholder="Arun, Nihal" value={friendText} onChange={(e) => setFriendText(e.target.value)} />
      </label>
      {suggestions.length > 0 && (
        <div className="chips" role="group" aria-label="Add a recent friend">
          {suggestions.map((n) => (
            <button type="button" key={n} onClick={() => setFriendText([...typed, n].join(', '))}>+ {n}</button>
          ))}
        </div>
      )}

      {rows.length > 1 && (
        <>
          <p className="hint">Change any amount. The others share what is left.</p>
          <ul className="people">
            {rows.map((r) => (
              <li key={r.key} className={r.key === 'me' ? 'mine' : ''}>
                <span>
                  {r.name}
                  <small>{r.key === 'me' ? 'Counts in your budget' : paidKeys.has(r.key) ? 'Already paid' : 'Owes you'}</small>
                </span>
                <span className="money num">₹
                  <input className="num" type="number" min="0" step="0.01" inputMode="decimal"
                    aria-label={r.key === 'me' ? 'My share' : `Share for ${r.name}`}
                    disabled={paidKeys.has(r.key)} value={fixed[r.key] ?? r.amount}
                    onChange={(e) => setFixed((f) => ({ ...f, [r.key]: e.target.value }))} />
                </span>
              </li>
            ))}
          </ul>
          <div className="split-foot">
            <span className="muted">Bill total <span className="num">{rupees(total)}</span></span>
            {Object.keys(fixed).some((k) => !paidKeys.has(k)) && (
              <button type="button" className="link"
                onClick={() => setFixed((f) => Object.fromEntries(Object.entries(f).filter(([k]) => paidKeys.has(k))))}>
                Split equally
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
