import { HttpError } from './validate.js';

// Protects your Gemini quota. Counts are held in memory, so they also reset
// when the server restarts.
export function scanLimit({ perUser, total }) {
  let day = '';
  let all = 0;
  const users = new Map();
  return (req, res, next) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) {
      day = today;
      all = 0;
      users.clear();
    }
    const used = users.get(req.user.id) || 0;
    if (used >= perUser) throw new HttpError(429, `You have used all ${perUser} scans for today. You can still type bills in.`);
    if (all >= total) throw new HttpError(429, "Today's scans for this site are used up. You can still type bills in.");
    users.set(req.user.id, used + 1);
    all += 1;
    next();
  };
}
