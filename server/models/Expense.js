import mongoose from 'mongoose';

export const CATEGORIES = ['Food', 'Travel', 'Academics', 'Shopping', 'Entertainment', 'Other'];

const expenseSchema = new mongoose.Schema({
  ownerId: { type: String, index: true }, // the Google account that saved it
  storeName: { type: String, required: true, trim: true, maxlength: 120 },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  category: { type: String, enum: CATEGORIES, default: 'Other' },
  totalAmount: { type: Number, required: true, min: 0.01 },
  isSplit: { type: Boolean, default: false },
  myShare: { type: Number, required: true, min: 0 },
  splits: [
    {
      name: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, min: 0 },
      settled: { type: Boolean, default: false },
    },
  ],
  items: [{ name: String, price: Number }],
  // GST, service charge, discount or round-off. Discounts are negative.
  taxes: [{ name: String, amount: Number }],
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Expense', expenseSchema);
