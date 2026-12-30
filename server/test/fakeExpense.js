// In-memory stand-in for the Mongoose model. It uses the real schema for
// validation and ids, and copies only the queries the routes use.
import Expense from '../models/Expense.js';

export function fakeExpense() {
  const docs = [];
  const matches = (doc, filter) => Object.entries(filter).every(([key, value]) => {
    if (key === 'splits._id') return Boolean(doc.splits.id(value));
    if (value?.$exists === false) return doc[key] === undefined;
    return String(doc[key]) === String(value);
  });
  const one = (filter) => docs.find((d) => matches(d, filter));
  const many = (filter) => docs.filter((d) => matches(d, filter));
  return {
    docs,
    find: (filter) => ({
      sort: () => ({
        lean: async () => many(filter).sort((a, b) => b.date.localeCompare(a.date)).map((d) => d.toObject()),
      }),
    }),
    async create(data) {
      const doc = new Expense(data);
      await doc.validate();
      doc.save = async () => { await doc.validate(); return doc; };
      docs.push(doc);
      return doc;
    },
    async countDocuments(filter) {
      return many(filter).length;
    },
    async findOne(filter) {
      return one(filter) ?? null;
    },
    async findOneAndDelete(filter) {
      const doc = one(filter);
      if (doc) docs.splice(docs.indexOf(doc), 1);
      return doc ?? null;
    },
    async findOneAndUpdate(filter, update) {
      const doc = one(filter);
      if (!doc) return null;
      doc.splits.id(filter['splits._id']).settled = update.$set['splits.$.settled'];
      return doc;
    },
    async updateMany(filter, update) {
      for (const doc of many(filter)) doc.set(update.$set);
    },
    async deleteMany(filter) {
      for (const doc of many(filter)) docs.splice(docs.indexOf(doc), 1);
    },
  };
}
