import { useState } from 'react';
import { parseFriends } from '../format.js';
import { computeSplit } from '../split.js';
import SplitEditor from './SplitEditor.jsx';

// Changes the split on a bill that is already saved. Paid shares stay locked.
export default function EditSplit({ bill, recent, onSave, onClose }) {
  const paid = bill.splits.filter((s) => s.settled);
  const unpaid = bill.splits.filter((s) => !s.settled);
  const [friendText, setFriendText] = useState(unpaid.map((s) => s.name).join(', '));
  const [fixed, setFixed] = useState(() =>
    Object.fromEntries(bill.splits.map((s) => [s.name.toLowerCase(), String(s.amount)])));
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  const paidKeys = new Set(paid.map((s) => s.name.toLowerCase()));
  const names = [...paid.map((s) => s.name), ...parseFriends(friendText).filter((n) => !paidKeys.has(n.toLowerCase()))];
  // Forget typed amounts for names that have been removed.
  const keys = new Set(['me', ...names.map((n) => n.toLowerCase())]);
  const active = Object.fromEntries(Object.entries(fixed).filter(([k]) => keys.has(k)));
  const { rows, error } = computeSplit(bill.totalAmount, names, active);

  // The saved amounts are only a starting point. On the first change, unpaid
  // ones are released so they can share what is left.
  const release = (values) =>
    Object.fromEntries(Object.entries(values).filter(([k]) => paidKeys.has(k)));

  function changeAmounts(update) {
    setFixed((values) => update(touched ? values : release(values)));
    setTouched(true);
  }

  function changeNames(text) {
    setFriendText(text);
    if (!touched) setFixed(release);
    setTouched(true);
  }

  async function save() {
    setSaving(true);
    const ok = await onSave(bill._id, {
      isSplit: names.length > 0,
      shares: rows.slice(1).map(({ name, amount }) => ({ name, amount })),
    });
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <div className="edit-split">
      <SplitEditor total={bill.totalAmount} friendText={friendText} setFriendText={changeNames}
        rows={rows} fixed={active} setFixed={changeAmounts} paid={paid} recent={recent} />
      {names.length === 0 && <p className="hint">Saving now removes the split, so the whole bill is yours.</p>}
      {names.length > 0 && error && <p className="error" role="alert">{error}</p>}
      <div className="split-foot">
        <button type="button" className="primary" disabled={saving || (names.length > 0 && Boolean(error))} onClick={save}>
          {saving ? 'Saving...' : 'Save split'}
        </button>
        <button type="button" className="link" onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}
