import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';

const PORT = process.env.PORT || 4000;
const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-expense';
const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');

if (!process.env.GOOGLE_CLIENT_ID || (process.env.SESSION_SECRET || '').length < 32) {
  console.error('Set GOOGLE_CLIENT_ID and a SESSION_SECRET of 32 or more characters in server/.env.');
  process.exit(1);
}

try {
  await mongoose.connect(URI, { serverSelectionTimeoutMS: 8000 });
} catch (err) {
  console.error(`Could not connect to MongoDB. Check MONGODB_URI in server/.env.\n${err.message}`);
  process.exit(1);
}

createApp().listen(PORT, HOST, () => console.log(`API ready on http://localhost:${PORT}`));
