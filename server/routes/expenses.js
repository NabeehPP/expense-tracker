import { Router } from 'express';
import mongoose from 'mongoose';
import { buildExpense, HttpError, splitByShares } from '../utils/validate.js';

const MAX_BILLS = 2000;

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'That record id is not valid.');
};

export default function expenseRoutes(Expense) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await Expense.find({ ownerId: req.user.id }).sort({ date: -1, createdAt: -1 }).lean());
  });

  router.post('/', async (req, res) => {
    if ((await Expense.countDocuments({ ownerId: req.user.id })) >= MAX_BILLS) {
      throw new HttpError(400, `You have reached ${MAX_BILLS} bills. Delete some old ones first.`);
    }
    // The owner comes from the signed cookie, never from the request body.
    res.status(201).json(await Expense.create({ ...buildExpense(req.body), ownerId: req.user.id }));
  });

  router.delete('/:expenseId', async (req, res) => {
    checkId(req.params.expenseId);
    const gone = await Expense.findOneAndDelete({ _id: req.params.expenseId, ownerId: req.user.id });
    if (!gone) throw new HttpError(404, 'That bill no longer exists.');
    res.status(204).end();
  });

  // Changes who owes what on a saved bill. Paid shares cannot be altered.
  router.put('/:expenseId/split', async (req, res) => {
    checkId(req.params.expenseId);
    const bill = await Expense.findOne({ _id: req.params.expenseId, ownerId: req.user.id });
    if (!bill) throw new HttpError(404, 'That bill no longer exists.');

    const shares = req.body?.isSplit && Array.isArray(req.body.shares) ? req.body.shares : [];
    const next = splitByShares(bill.totalAmount, shares);
    const old = new Map(bill.splits.map((s) => [s.name.toLowerCase(), s]));
    const splits = next.splits.map((s) => {
      const before = old.get(s.name.toLowerCase());
      return before ? { ...s, _id: before._id, settled: before.settled } : s;
    });
    for (const paid of bill.splits.filter((s) => s.settled)) {
      const kept = splits.find((s) => String(s._id) === String(paid._id));
      if (!kept || Math.round(kept.amount * 100) !== Math.round(paid.amount * 100)) {
        throw new HttpError(409, `${paid.name} has already paid. Undo that in Split Tracker first.`);
      }
    }

    bill.set({ splits, isSplit: splits.length > 0, myShare: next.myShare });
    res.json(await bill.save());
  });

  // Marks one friend's share as paid. Send { "settled": false } to undo.
  router.patch('/:expenseId/splits/:splitId', async (req, res) => {
    const { expenseId, splitId } = req.params;
    checkId(expenseId);
    checkId(splitId);
    const settled = req.body?.settled !== false;
    const updated = await Expense.findOneAndUpdate(
      { _id: expenseId, ownerId: req.user.id, 'splits._id': splitId },
      { $set: { 'splits.$.settled': settled } },
      { returnDocument: 'after' },
    );
    if (!updated) throw new HttpError(404, 'That share no longer exists.');
    res.json(updated);
  });

  return router;
}
