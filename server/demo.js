// Runs the API with sample data held in memory (no MongoDB or Gemini key needed).
import { createApp } from './app.js';
import { fakeExpense } from './test/fakeExpense.js';
import { buildExpense } from './utils/validate.js';

const Expense = fakeExpense();
const month = new Date().toISOString().slice(0, 8);
const sample = [
  ['Rahmath Restaurant', '28', 'Food', 600, ['Arun', 'Nihal']],
  ['KSRTC Bus Ticket', '21', 'Travel', 340],
  ['Campus Book Stall', '14', 'Academics', 1250],
  ['PVR Cinemas', '12', 'Entertainment', 900, ['Arun', 'Fathima']],
  ['Lulu Hypermarket', '05', 'Shopping', 2184.5],
];
for (const [storeName, day, category, totalAmount, friends] of sample) {
  await Expense.create({ ...buildExpense({ storeName, date: month + day, category, totalAmount, friends, isSplit: !!friends }), ownerId: 'demo-user' });
}
const scan = JSON.stringify({ storeName: 'Rahmath Restaurant', date: `${month}28`, totalAmount: 600, category: 'Food',
  items: [{ name: 'Chicken biryani x2', price: 440 }, { name: 'Lime juice x3', price: 120 }, ], taxes: [{ name: 'CGST 2.5%', amount: 20 }, { name: 'SGST 2.5%', amount: 20 }] });
createApp({ Expense, demo: true, readReceipt: async () => scan }).listen(4000, '127.0.0.1', () => console.log('DEMO API (sample data, fake scan) on http://localhost:4000'));
