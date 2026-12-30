import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { rupees, sum, today } from './format.js';
import { Printer } from './components/Art.jsx';
import SnapBill from './components/SnapBill.jsx';
import SplitTracker from './components/SplitTracker.jsx';

const TABS = [
  ['snap', 'Snap Bill Record'],
  ['split', 'Split Tracker'],
];

export default function Tracker({ user, onSignOut }) {
  const [activeTab, setActiveTab] = useState('snap');
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [wiping, setWiping] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const unpaid = expenses.flatMap((e) => e.splits).filter((s) => !s.settled);
  const owed = unpaid.length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todaySpent = sum(expenses.filter((e) => e.date === today()), (e) => e.myShare);
  const status = loading ? 'Opening your ledger...' : [
    todaySpent ? `Your share today is ${rupees(todaySpent)}.` : 'No bills dated today yet.',
    owed ? `Friends owe you ${rupees(sum(unpaid, (s) => s.amount))}.` : 'Nobody owes you anything.',
  ].join(' ');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setExpenses(await api.list());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = (bill) => {
    setExpenses((list) => [bill, ...list].sort((a, b) => b.date.localeCompare(a.date)));
    setToast(`Saved ${bill.storeName}`);
  };

  async function remove(id) {
    try {
      await api.remove(id);
      setExpenses((list) => list.filter((e) => e._id !== id));
      setToast('Bill deleted');
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  async function deleteAll() {
    try {
      await api.deleteMyData();
      setExpenses([]);
      setToast('All your bills were deleted');
    } catch (e) {
      setError(e.message);
    }
    setWiping(false);
  }

  async function split(expenseId, body) {
    try {
      const updated = await api.split(expenseId, body);
      setExpenses((list) => list.map((e) => (e._id === updated._id ? updated : e)));
      setToast('Split updated');
      setError('');
      return true;
    } catch (e) {
      setError(e.message);
      setToast(e.message);
      return false;
    }
  }

  async function settle(expenseId, splitId, settled) {
    try {
      const updated = await api.settle(expenseId, splitId, settled);
      setExpenses((list) => list.map((e) => (e._id === updated._id ? updated : e)));
      setToast(settled ? 'Marked as paid' : 'Moved back to unpaid');
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="page">
      <header className="top">
        <h1>Smart Expense <span>&amp; Split Tracker</span></h1>
        <nav className="tabs" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button key={id} aria-current={activeTab === id ? 'page' : undefined} onClick={() => setActiveTab(id)}>
              {label}
              {id === 'split' && owed > 0 && <span className="badge" aria-label={`${owed} unpaid`}>{owed}</span>}
            </button>
          ))}
        </nav>
      </header>

      {error && (
        <div className="banner" role="alert">
          {error} <button className="link" onClick={load}>Try again</button>
        </div>
      )}

      <section className="welcome">
        <div>
          <h2>{greeting}, {user.name}</h2>
          <p>{status}</p>
        </div>
        <Printer />
      </section>

      <main>
        {/* Both stay mounted so a half-checked bill survives a tab switch. */}
        <div hidden={activeTab !== 'snap'}>
          <SnapBill userId={user.id} expenses={expenses} loading={loading} onSaved={add} onDelete={remove} onSplit={split} />
        </div>
        <div hidden={activeTab !== 'split'}>
          <SplitTracker expenses={expenses} loading={loading} onSettle={settle} />
        </div>
      </main>
      <footer className="account">
        <span className="muted">Signed in as {user.email}</span>
        <button className="secondary" onClick={onSignOut}>Sign out</button>
        <button className="link" onBlur={() => setWiping(false)} onClick={() => (wiping ? deleteAll() : setWiping(true))}>
          {wiping ? 'Confirm: delete all my bills?' : 'Delete all my bills'}
        </button>
      </footer>
      <p className="toast" role="status">{toast}</p>
    </div>
  );
}
