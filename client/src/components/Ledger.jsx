import { Fragment, useState } from 'react';
import { CATEGORY_COLORS, monthName, rupees, shortDate, toCsv } from '../format.js';
import EditSplit from './EditSplit.jsx';

function download(bills, month) {
  const url = URL.createObjectURL(new Blob([toCsv(bills)], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `expenses-${month}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Ledger({ bills, month, loading, onDelete, recent, onSplit }) {
  const [confirming, setConfirming] = useState(null);
  const [open, setOpen] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState(null);

  const categories = [...new Set(bills.map((b) => b.category))];
  const active = categories.includes(category) ? category : '';
  const q = query.trim().toLowerCase();
  const shown = bills.filter(
    (b) => (!active || b.category === active)
      && (!q || [b.storeName, ...b.items.map((i) => i.name), ...b.splits.map((s) => s.name)].join(' ').toLowerCase().includes(q)),
  );

  return (
    <section className="card ledger">
      <div className="ledger-head">
        <h2>Bills in {monthName(month)}</h2>
        {shown.length > 0 && <button className="secondary" onClick={() => download(shown, month)}>Download CSV</button>}
      </div>

      {bills.length > 0 && (
        <>
          <input type="search" aria-label="Search bills" placeholder="Search store, item or friend"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="chips" role="group" aria-label="Filter by category">
            {['', ...categories].map((c) => (
              <button key={c} aria-pressed={active === c} onClick={() => setCategory(c)}>{c || 'All'}</button>
            ))}
          </div>
        </>
      )}

      {loading ? (
        <p className="empty">Loading your bills...</p>
      ) : shown.length === 0 ? (
        <p className="empty">{bills.length ? 'No bills match your search.' : 'No bills for this month. Add a photo or type one in.'}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Store</th><th>Category</th>
              <th className="right">Total bill</th><th className="right">My share</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((e) => (
              <Fragment key={e._id}>
                <tr>
                  <td className="c-date">{shortDate(e.date)}</td>
                  <td className="c-store">
                    <button aria-expanded={open === e._id} onClick={() => setOpen(open === e._id ? null : e._id)}>
                      {e.storeName}
                    </button>
                  </td>
                  <td className="c-cat">
                    <span className="pill"><i style={{ background: CATEGORY_COLORS[e.category] }} />{e.category}</span>
                  </td>
                  <td className="c-total right num"><span className="cell-label">Total </span>{rupees(e.totalAmount)}</td>
                  <td className="c-share right num"><strong>{rupees(e.myShare)}</strong></td>
                  <td className="c-del right">
                    <button
                      className={`del ${confirming === e._id ? 'armed' : ''}`}
                      aria-label={confirming === e._id ? `Confirm delete ${e.storeName}` : `Delete ${e.storeName}`}
                      onClick={() => (confirming === e._id ? onDelete(e._id) : setConfirming(e._id))}
                      onBlur={() => setConfirming(null)}
                    >
                      {confirming === e._id ? 'Delete?' : '×'}
                    </button>
                  </td>
                </tr>
                {open === e._id && (
                  <tr className="detail">
                    <td colSpan={6}>
                      {e.items.length === 0 && e.splits.length === 0 && !e.taxes?.length && <p>No items saved for this bill.</p>}
                      {e.items.map((i) => (
                        <p key={i._id}><span>{i.name}</span><span className="num">{rupees(i.price)}</span></p>
                      ))}
                      {e.taxes?.map((t) => (
                        <p key={t._id} className="muted"><span>{t.name}</span><span className="num">{rupees(t.amount)}</span></p>
                      ))}
                      <p><span>My share</span><span className="num">{rupees(e.myShare)}</span></p>
                      {e.splits.map((s) => (
                        <p key={s._id}>
                          <span>{s.name} {s.settled ? 'paid you' : 'owes you'}</span>
                          <span className={`num ${s.settled ? 'safe' : 'warn'}`}>{rupees(s.amount)}</span>
                        </p>
                      ))}
                      {editing === e._id ? (
                        <EditSplit bill={e} recent={recent} onSave={onSplit} onClose={() => setEditing(null)} />
                      ) : (
                        <button className="secondary edit-btn" onClick={() => setEditing(e._id)}>
                          {e.splits.length ? 'Edit split' : 'Split this bill'}
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
