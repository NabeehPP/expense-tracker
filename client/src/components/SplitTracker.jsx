import { useState } from 'react';
import { reminderText, rupees, shortDate, sum } from '../format.js';
import { Jar } from './Art.jsx';

export default function SplitTracker({ expenses, loading, onSettle }) {
  const [busy, setBusy] = useState(() => new Set());

  const shares = expenses.flatMap((e) => e.splits.map((s) => ({ ...s, bill: e })));
  const pending = shares.filter((s) => !s.settled);
  const settled = shares.filter((s) => s.settled);

  // "Arun" and "arun" are the same person.
  const friends = Object.values(
    pending.reduce((map, s) => {
      const key = s.name.toLowerCase();
      map[key] ??= { key, name: s.name, shares: [] };
      map[key].shares.push(s);
      return map;
    }, {}),
  )
    .map((f) => ({ ...f, total: sum(f.shares, (s) => s.amount) }))
    .sort((a, b) => b.total - a.total);

  async function toggle(share, value) {
    setBusy((b) => new Set(b).add(share._id));
    await onSettle(share.bill._id, share._id, value);
    setBusy((b) => { const next = new Set(b); next.delete(share._id); return next; });
  }

  const total = sum(pending, (s) => s.amount);
  const collected = sum(settled, (s) => s.amount);
  const done = total + collected ? (collected / (total + collected)) * 100 : 0;
  const [arming, setArming] = useState(null);

  async function settleAll(friend) {
    setArming(null);
    for (const share of friend.shares) await toggle(share, true);
  }

  const row = (s, action, value) => (
    <li key={s._id}>
      <div>
        <strong>{s.name}</strong>
        <span className="muted">{s.bill.storeName} · {shortDate(s.bill.date)}</span>
      </div>
      <span className="num">{rupees(s.amount)}</span>
      <button className={value ? 'secondary' : 'link'} disabled={busy.has(s._id)} onClick={() => toggle(s, value)}>
        {busy.has(s._id) ? 'Saving...' : action}
      </button>
    </li>
  );

  if (loading) return <p className="empty">Loading your splits...</p>;

  return (
    <div className="split">
      <section className="card pending">
        <Jar fill={done / 100} />
        <h2>Total pending to collect</h2>
        <p className={`hero num ${total ? 'warn' : 'safe'}`}>{rupees(total)}</p>
        <p className="muted">
          {total
            ? `From ${friends.length} ${friends.length === 1 ? 'friend' : 'friends'}`
            : shares.length ? 'All settled up.' : 'Split a bill in Snap Bill Record to see it here.'}
        </p>
        {shares.length > 0 && (
          <>
            <div className="meter"><span className="safe" style={{ width: `${done}%` }} /></div>
            <p className="muted">{rupees(collected)} of {rupees(total + collected)} collected</p>
          </>
        )}
      </section>

      {friends.length > 0 && (
        <>
          <ul className="friends" aria-label="Balance for each friend">
            {friends.map((f) => (
              <li className="card" key={f.key}>
                <div className="who">
                  <span className="avatar" aria-hidden="true">{[...f.name][0].toUpperCase()}</span>
                  <strong>{f.name}</strong>
                </div>
                <span><span className="num warn">{rupees(f.total)}</span> pending</span>
                <div className="friend-actions">
                  <a className="secondary" target="_blank" rel="noreferrer"
                    href={`https://wa.me/?text=${encodeURIComponent(reminderText(f))}`}>Remind on WhatsApp</a>
                  <button className="link" onBlur={() => setArming(null)}
                    onClick={() => (arming === f.key ? settleAll(f) : setArming(f.key))}>
                    {arming === f.key ? 'Confirm: all paid?' : 'Mark all paid'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <section className="card">
            <h2>Unpaid splits</h2>
            <ul className="shares-list">{pending.map((s) => row(s, 'Mark Paid', true))}</ul>
          </section>
        </>
      )}

      {settled.length > 0 && (
        <details className="settled">
          <summary>Settled ({settled.length})</summary>
          <ul className="shares-list">{settled.slice(0, 20).map((s) => row(s, 'Undo', false))}</ul>
        </details>
      )}
    </div>
  );
}
