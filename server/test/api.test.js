import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { fakeExpense } from './fakeExpense.js';
import { splitBill } from '../utils/money.js';

let server, base;
let cookie = '';

// Test double for Google: the "credential" is just the email address.
const verifyGoogle = async (email) => ({ id: `id-${email}`, email, name: 'T' });

const signIn = async (email) => {
  const res = await fetch(`${base}/auth/google`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ credential: email }) });
  return { status: res.status, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '' };
};
let scanText = '';
const Expense = fakeExpense();

before(async () => {
  server = createApp({ Expense, verifyGoogle, readReceipt: async () => scanText }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
  cookie = (await signIn('me@x.com')).cookie;
});
after(() => server.close());

const send = (path, method, body) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body && JSON.stringify(body) });

const photo = (type = 'image/png') => {
  const form = new FormData();
  form.append('receipt', new Blob(['fake'], { type }), 'bill');
  return fetch(`${base}/receipts/scan`, { method: 'POST', body: form, headers: { Cookie: cookie } });
};

test('shares always add up to the bill', () => {
  for (const [total, n] of [[600, 2], [100, 2], [0.05, 3], [999.99, 6]]) {
    const { friendShare, myShare } = splitBill(total, n);
    assert.equal(Math.round((friendShare * n + myShare) * 100), Math.round(total * 100));
  }
});

test('save, mark paid, undo, delete', async () => {
  const res = await send('/expenses', 'POST', {
    storeName: 'Rahmath Restaurant', date: '2026-12-28', category: 'Food', totalAmount: 600,
    isSplit: true, friends: ['Arun', ' Nihal ', 'arun'], myShare: 1,
  });
  assert.equal(res.status, 201);
  const bill = await res.json();
  assert.equal(bill.myShare, 200);
  assert.deepEqual(bill.splits.map((s) => [s.name, s.amount, s.settled]), [['Arun', 200, false], ['Nihal', 200, false]]);

  const url = `/expenses/${bill._id}/splits/${bill.splits[0]._id}`;
  assert.equal((await (await send(url, 'PATCH')).json()).splits[0].settled, true);
  assert.equal((await (await send(url, 'PATCH', { settled: false })).json()).splits[0].settled, false);
  assert.equal((await send(`/expenses/${bill._id}`, 'DELETE')).status, 204);
  assert.equal((await send(url, 'PATCH')).status, 404);
});

test('rejects bad input', async () => {
  const ok = { storeName: 'A', date: '2026-12-01', totalAmount: 10 };
  for (const bad of [{ date: '2026-02-30' }, { totalAmount: -1 }, { storeName: ' ' }, { isSplit: true, friends: [] }]) {
    assert.equal((await send('/expenses', 'POST', { ...ok, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await send('/expenses/nope', 'DELETE')).status, 400);
});

test('scan cleans up what the model returns', async () => {
  scanText = JSON.stringify({ storeName: ' Cafe ', date: '28/12/26', totalAmount: '240', category: 'Snacks', items: [{ name: 'Tea', price: 40 }, { name: '', price: 1 }] });
  assert.deepEqual(await (await photo()).json(), { storeName: 'Cafe', date: '', totalAmount: 240, category: 'Other', items: [{ name: 'Tea', price: 40 }], taxes: [] });
  scanText = 'not json';
  assert.equal((await photo()).status, 502);
  assert.equal((await photo('application/pdf')).status, 415);
});

test('taxes and round-off are saved with the bill', async () => {
  const res = await send('/expenses', 'POST', {
    storeName: 'A', date: '2026-12-28', totalAmount: 661,
    taxes: [{ name: 'CGST', amount: 15.75 }, { name: 'Round off', amount: -0.5 }],
  });
  const bill = await res.json();
  assert.deepEqual(bill.taxes.map((t) => [t.name, t.amount]), [['CGST', 15.75], ['Round off', -0.5]]);
});

test('custom shares, then editing a saved split', async () => {
  const res = await send('/expenses', 'POST', {
    storeName: 'B', date: '2026-12-28', totalAmount: 661, isSplit: true,
    shares: [{ name: 'Arun', amount: 300 }, { name: 'Nihal', amount: 200 }],
  });
  const bill = await res.json();
  assert.equal(bill.myShare, 161);

  await send(`/expenses/${bill._id}/splits/${bill.splits[0]._id}`, 'PATCH');
  const url = `/expenses/${bill._id}/split`;
  const change = (shares) => send(url, 'PUT', { isSplit: true, shares });

  const ok = await (await change([{ name: 'Arun', amount: 300 }, { name: 'Nihal', amount: 100 }])).json();
  assert.equal(ok.myShare, 261);
  assert.deepEqual(ok.splits.map((s) => s.settled), [true, false]);
  assert.equal((await change([{ name: 'Arun', amount: 50 }])).status, 409);
  assert.equal((await send(url, 'PUT', { isSplit: false })).status, 409);
  assert.equal((await change([{ name: 'Arun', amount: 300 }, { name: 'Nihal', amount: 900 }])).status, 400);
});
