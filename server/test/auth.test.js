import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { fakeExpense } from './fakeExpense.js';

process.env.SCANS_PER_USER = '2';
const Expense = fakeExpense();
let server, base;

before(async () => {
  server = createApp({
    Expense,
    verifyGoogle: async (email) => ({ id: `id-${email}`, email, name: 'T' }),
    readReceipt: async () => JSON.stringify({ storeName: 'S', totalAmount: 10 }),
  }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const call = (path, method = 'GET', cookie = '', body) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: body && JSON.stringify(body) });

const signIn = async (email) =>
  (await call('/auth/google', 'POST', '', { credential: email })).headers.get('set-cookie')?.split(';')[0];

test('nothing works without signing in', async () => {
  for (const [path, method] of [['/expenses', 'GET'], ['/expenses', 'POST'], ['/receipts/scan', 'POST'], ['/auth/me', 'GET']]) {
    assert.equal((await call(path, method)).status, 401, path);
  }
  assert.equal((await call('/expenses', 'GET', 'session=forged')).status, 401);
  assert.equal((await call('/auth/demo', 'POST')).status, 404, 'demo sign-in must not exist');
});

test("one person can never see or change another's bills", async () => {
  const asha = await signIn('asha@x.com');
  const ravi = await signIn('ravi@x.com');
  const bill = await (await call('/expenses', 'POST', asha, {
    storeName: 'A', date: '2026-12-30', totalAmount: 100, isSplit: true, friends: ['Z'], ownerId: 'id-ravi@x.com',
  })).json();
  assert.equal(bill.ownerId, 'id-asha@x.com');

  assert.deepEqual(await (await call('/expenses', 'GET', ravi)).json(), []);
  const url = `/expenses/${bill._id}`;
  assert.equal((await call(url, 'DELETE', ravi)).status, 404);
  assert.equal((await call(`${url}/split`, 'PUT', ravi, { isSplit: false })).status, 404);
  assert.equal((await call(`${url}/splits/${bill.splits[0]._id}`, 'PATCH', ravi)).status, 404);
  await call('/auth/my-data', 'DELETE', ravi);
  assert.equal((await (await call('/expenses', 'GET', asha)).json()).length, 1);
});

test('old bills go to the owner only, and the invite list is enforced', async () => {
  await Expense.create({ storeName: 'Old', date: '2026-01-01', totalAmount: 5, myShare: 5 });
  process.env.OWNER_EMAIL = 'boss@x.com';
  const other = await signIn('other@x.com');
  assert.equal((await (await call('/expenses', 'GET', other)).json()).length, 0);
  const boss = await signIn('boss@x.com');
  assert.equal((await (await call('/expenses', 'GET', boss)).json())[0].storeName, 'Old');

  process.env.INVITED_EMAILS = 'boss@x.com';
  assert.equal((await call('/auth/google', 'POST', '', { credential: 'new@x.com' })).status, 403);
  assert.equal((await call('/expenses', 'GET', other)).status, 401);
  delete process.env.INVITED_EMAILS;
});

test('scans are limited per person', async () => {
  const cookie = await signIn('scan@x.com');
  const scan = () => {
    const form = new FormData();
    form.append('receipt', new Blob(['x'], { type: 'image/png' }), 'b.png');
    return fetch(`${base}/receipts/scan`, { method: 'POST', body: form, headers: { Cookie: cookie } });
  };
  assert.deepEqual([(await scan()).status, (await scan()).status, (await scan()).status], [200, 200, 429]);
});
