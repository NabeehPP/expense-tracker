import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Printer } from './Art.jsx';

// Loads Google's sign-in script once.
function loadGoogle() {
  if (window.google?.accounts) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error("Couldn't load Google sign-in. Check your connection or ad blocker."));
    };
    document.head.append(script);
  });
}

export default function SignIn({ onSignedIn }) {
  const button = useRef(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState('');

  const finish = (promise) => promise.then(onSignedIn).catch((e) => setError(e.message));

  useEffect(() => {
    let active = true;
    api.config()
      .then(async (config) => {
        if (!active) return;
        setDemo(config.demo);
        if (!config.googleClientId) return;
        await loadGoogle();
        if (!active) return;
        window.google.accounts.id.initialize({
          client_id: config.googleClientId,
          callback: ({ credential }) => finish(api.googleSignIn(credential)),
        });
        window.google.accounts.id.renderButton(button.current, { theme: 'outline', size: 'large', width: 260 });
      })
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, []);

  return (
    <main className="signin card">
      <Printer />
      <h1>Smart Expense &amp; Split Tracker</h1>
      <p>Scan your bills, stick to your budget and see who owes you.</p>
      <div ref={button} className="google-button" />
      {demo && <button className="primary" onClick={() => finish(api.demoSignIn())}>Try the demo</button>}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted">
        Your bills are private to your account, though the person running this site can access its database.
        Receipt photos are sent to Google Gemini to be read.
      </p>
    </main>
  );
}
