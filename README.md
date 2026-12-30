# Smart Expense & Split Tracker

Scan a bill, keep your own share in your budget, and track what friends owe you.

## Think of it like a restaurant

| Part | Everyday version | Where |
|---|---|---|
| React app | The dining table: what you see and touch | `client/src` |
| Express API | The waiter: carries requests back and forth | `server/routes` |
| Gemini | A friend who reads the crumpled bill aloud | `server/utils/gemini.js` |
| Confirmation slip | You double-checking before paying | `ConfirmSlip.jsx` |
| MongoDB | The notebook where every bill is written down | `server/models/Expense.js` |

## Try it with no setup (sample data)

Needs Node 20.19 or newer. Open two terminals.

    cd server && npm install && npm run demo
    cd client && npm install && npm run dev

Open http://localhost:5173. In demo mode, every photo "scans" as the same sample bill,
and data disappears when you stop the server.

## Run it for real

1. Start MongoDB. With Docker: `docker run -d --name expense-mongo -p 127.0.0.1:27017:27017 -v expense-data:/data/db mongo`
   (or paste a MongoDB Atlas connection string into `.env`).
2. `cd server`, then `cp .env.example .env` and add your `GEMINI_API_KEY`
   (from https://aistudio.google.com/apikey).
3. `npm run dev` in `server`, and `npm run dev` in `client`.

`npm test` in `server` runs the API tests (no database or key needed).

## API

| Method | Path | Does |
|---|---|---|
| POST | `/api/receipts/scan` | photo (field `receipt`) to bill details |
| GET | `/api/expenses` | list bills |
| POST | `/api/expenses` | save a bill (send `friends: ["Arun"]` to split) |
| PATCH | `/api/expenses/:expenseId/splits/:splitId` | mark paid (`{"settled": false}` undoes) |
| DELETE | `/api/expenses/:expenseId` | delete a bill |

## Good to know

- **Splits:** like cutting a cake, the slices must add back to the whole. ₹100 split three
  ways is ₹33.33 for each friend and ₹33.34 for you.
- **Budget:** stored in this browser only, and counts the current month's "My share".
- **No login yet.** It is a single-person app for your own computer. Add sign-in before
  putting it online, or anyone with the link can read and delete your bills.
- **Privacy:** receipt photos are sent to Google's Gemini API to be read; this app does not store them.
