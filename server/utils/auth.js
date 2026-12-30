import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { HttpError } from './validate.js';

const COOKIE = 'session';
const WEEK = 7 * 24 * 60 * 60;

// Checks with Google's public keys that the sign-in really came from Google
// and was made for this app.
export async function verifyGoogle(credential) {
  const client = new OAuth2Client();
  const ticket = await client.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
  const p = ticket.getPayload();
  if (!p.email_verified) throw new HttpError(403, 'Verify your Google email address first.');
  return { id: p.sub, email: p.email, name: p.given_name || p.name || p.email };
}

// INVITED_EMAILS empty means anyone with a Google account may join.
export function isInvited(email) {
  const list = (process.env.INVITED_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.length === 0 || list.includes(email.toLowerCase());
}

const cookieOptions = () => ({ httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });

export function startSession(res, user, secret) {
  const token = jwt.sign(user, secret, { expiresIn: WEEK });
  res.cookie(COOKIE, token, { ...cookieOptions(), maxAge: WEEK * 1000 });
}

export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions());

export const requireUser = (secret) => (req, res, next) => {
  try {
    const { id, email, name } = jwt.verify(req.cookies[COOKIE], secret, { algorithms: ['HS256'] });
    // Removing someone from the invite list locks them out straight away.
    if (!isInvited(email)) throw new Error('not invited');
    req.user = { id, email, name };
  } catch {
    throw new HttpError(401, 'Please sign in again.');
  }
  next();
};
