import { useState } from 'react';
import { api } from '../api.js';
import { CATEGORIES, parseFriends, rupees, sum } from '../format.js';
import { computeSplit } from '../split.js';
import SplitEditor from './SplitEditor.jsx';

export default function ConfirmSlip({ draft, setDraft, recent, onSaved, onCancel }) {
  const [isSplit, setIsSplit] = useState(false);
  const [friendText, setFriendText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const total = Number(draft.totalAmount) || 0;
  const friends = isSplit ? parseFriends(friendText) : [];
  const [fixed, setFixed] = useState({});
  // Forget typed amounts for names that have been removed.
  const keys = new Set(['me', ...friends.map((n) => n.toLowerCase())]);
  const active = Object.fromEntries(Object.entries(fixed).filter(([k]) => keys.has(k)));
  const split = computeSplit(total, friends, active);

  const set = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  const linesTotal = (d) => sum([...d.items, ...d.taxes], (l) => Number(l.amount) || 0);

  // Changing any amount (or removing a line) re-adds the total.
  function changeLines(list, change, retotal) {
    setDraft((d) => {
      const next = { ...d, [list]: change(d[list]) };
      if (retotal) next.totalAmount = String(Math.max(0, linesTotal(next)));
      return next;
    });
  }

  const added = linesTotal(draft);
  const mismatch = draft.items.length > 0 && Math.abs(added - total) >= 0.01;

  const lines = (list, title, one) => (
    <fieldset className="items">
      <legend>{title}</legend>
      {draft[list].map((line) => (
        <div className="item" key={line.id}>
          <input aria-label={`${one} name`} placeholder={`${one} name`} value={line.name}
            onChange={(e) => changeLines(list, (all) => all.map((l) => (l.id === line.id ? { ...l, name: e.target.value } : l)))} />
          <input aria-label={`Amount for ${line.name || one}`} className="num" type="number" step="0.01" placeholder="0"
            value={line.amount}
            onChange={(e) => changeLines(list, (all) => all.map((l) => (l.id === line.id ? { ...l, amount: e.target.value } : l)), true)} />
          <button type="button" className="del" aria-label={`Remove ${line.name || one}`}
            onClick={() => changeLines(list, (all) => all.filter((l) => l.id !== line.id), Boolean(Number(line.amount)))}>×</button>
        </div>
      ))}
      <button type="button" className="link add-line"
        onClick={() => changeLines(list, (all) => [...all, { id: crypto.randomUUID(), name: '', amount: '' }])}>
        + Add {one.toLowerCase()}
      </button>
    </fieldset>
  );

  async function save(e) {
    e.preventDefault();
    if (isSplit && friends.length === 0) return setError("Add at least one friend's name.");
    if (isSplit && split.error) return setError(split.error);
    setSaving(true);
    setError('');
    try {
      onSaved(await api.create({
        storeName: draft.storeName,
        date: draft.date,
        category: draft.category,
        totalAmount: total,
        isSplit,
        shares: split.rows.slice(1).map(({ name, amount }) => ({ name, amount })),
        items: draft.items.map(({ name, amount }) => ({ name, price: Number(amount) || 0 })),
        taxes: draft.taxes.map(({ name, amount }) => ({ name, amount: Number(amount) || 0 })),
      }));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="slip-wrap">
      <form className="slip" onSubmit={save}>
        <h2>Check the details</h2>
        <label className="field">Store
          <input required maxLength={120} value={draft.storeName} onChange={set('storeName')} />
        </label>
        <div className="pair">
          <label className="field">Date
            <input required type="date" value={draft.date} onChange={set('date')} />
          </label>
          <label className="field">Category
            <select value={draft.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        </div>
        {draft.dateGuessed && <p className="hint">No date found on the bill, so today is filled in.</p>}

        {lines('items', 'Items', 'Item')}
        {lines('taxes', 'GST and other charges', 'Charge')}

        <label className="field total-field">Total (₹)
          <input required className="num" type="number" min="0.01" step="0.01" inputMode="decimal"
            value={draft.totalAmount} onChange={set('totalAmount')} />
        </label>

        {mismatch && (
          <p className="hint warn">
            Items and charges add up to {rupees(added)}.{' '}
            <button type="button" className="link" onClick={() => setDraft((d) => ({ ...d, totalAmount: String(added) }))}>
              Use this total
            </button>
          </p>
        )}

        <label className="switch">
          <span>Split with friends?</span>
          <input type="checkbox" role="switch" checked={isSplit} onChange={(e) => setIsSplit(e.target.checked)} />
        </label>

        {isSplit && (
          <>
            <SplitEditor total={total} friendText={friendText} setFriendText={setFriendText}
              rows={split.rows} fixed={active} setFixed={setFixed} recent={recent} />
            {friends.length > 0 && total > 0 && split.error && <p className="error">{split.error}</p>}
          </>
        )}

        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary wide" disabled={saving}>{saving ? 'Saving...' : 'Save Record'}</button>
        <button type="button" className="link" onClick={onCancel}>Discard</button>
      </form>
    </div>
  );
}
