import { Router } from 'express';
import { endSession, isInvited, requireUser, startSession } from '../utils/auth.js';
import { HttpError } from '../utils/validate.js';

export default function authRoutes({ Expense, secret, verify, demo }) {
  const router = Router();

  router.get('/config', (req, res) => {
    res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '', demo });
  });

  router.post('/google', async (req, res) => {
    let user;
    try {
      user = await verify(String(req.body?.credential ?? ''));
    } catch (err) {
      if (err instanceof HttpError) throw err;
      console.error('Google sign-in failed:', err.message);
      throw new HttpError(401, 'Google sign-in failed. Please try again.');
    }
    if (!isInvited(user.email)) throw new HttpError(403, 'This app is invite only. Ask the owner to add your email.');

    // Bills saved before sign-in existed have no owner. Give them to OWNER_EMAIL.
    const owner = process.env.OWNER_EMAIL?.trim().toLowerCase();
    if (owner && owner === user.email.toLowerCase()) {
      await Expense.updateMany({ ownerId: { $exists: false } }, { $set: { ownerId: user.id } });
    }
    startSession(res, user, secret);
    res.json(user);
  });

  // Only exists in demo.js, never on a real server.
  if (demo) {
    router.post('/demo', (req, res) => {
      const user = { id: 'demo-user', email: 'demo@example.com', name: 'Demo' };
      startSession(res, user, secret);
      res.json(user);
    });
  }

  router.get('/me', requireUser(secret), (req, res) => res.json(req.user));

  router.post('/logout', (req, res) => {
    endSession(res);
    res.status(204).end();
  });

  router.delete('/my-data', requireUser(secret), async (req, res) => {
    await Expense.deleteMany({ ownerId: req.user.id });
    res.status(204).end();
  });

  return router;
}
