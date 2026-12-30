import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import Expense from './models/Expense.js';
import authRoutes from './routes/auth.js';
import expenseRoutes from './routes/expenses.js';
import receiptRoutes from './routes/receipts.js';
import { requireUser, verifyGoogle } from './utils/auth.js';
import { readReceipt } from './utils/gemini.js';
import { scanLimit } from './utils/scanLimit.js';

const BUILT_SITE = fileURLToPath(new URL('../client/dist', import.meta.url));

// The database model, sign-in check and AI call are passed in so tests can swap them out.
export function createApp(deps = {}) {
  const app = express();
  const model = deps.Expense || Expense;
  const secret = process.env.SESSION_SECRET || randomBytes(32).toString('hex');

  app.set('trust proxy', 1); // hosting services sit in front of the app
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  app.use('/api/auth', authRoutes({ Expense: model, secret, verify: deps.verifyGoogle || verifyGoogle, demo: Boolean(deps.demo) }));

  // Everything below needs a signed-in person.
  const signedIn = requireUser(secret);
  const limit = scanLimit({
    perUser: Number(process.env.SCANS_PER_USER) || 20,
    total: Number(process.env.SCANS_TOTAL) || 200,
  });
  app.use('/api/expenses', signedIn, expenseRoutes(model));
  app.use('/api/receipts', signedIn, receiptRoutes(deps.readReceipt || readReceipt, limit));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // In production the same server also hands out the built React app.
  if (existsSync(BUILT_SITE)) app.use(express.static(BUILT_SITE));
  app.use((req, res) => res.status(404).send('Not found.'));

  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      return res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'That photo is over 10 MB.' : 'Upload one photo at a time.' });
    }
    if (err.name === 'ValidationError') return res.status(400).json({ error: err.message });
    const status = err.status >= 400 && err.status < 600 ? err.status : 500;
    if (status >= 500) console.error(err);
    const expected = err.constructor.name === 'HttpError';
    res.status(status).json({ error: expected ? err.message : 'Something went wrong on the server. Please try again.' });
  });

  return app;

  export default createApp();
}
