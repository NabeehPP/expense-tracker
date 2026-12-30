import { useEffect, useState } from 'react';
import { api } from './api.js';
import SignIn from './components/SignIn.jsx';
import Tracker from './Tracker.jsx';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null));
    const out = () => setUser(null);
    window.addEventListener('signed-out', out);
    return () => window.removeEventListener('signed-out', out);
  }, []);

  async function signOut() {
    await api.signOut().catch(() => {});
    window.google?.accounts.id.disableAutoSelect();
    setUser(null);
  }

  if (user === undefined) return <p className="empty">Opening...</p>;
  if (!user) return <SignIn onSignedIn={setUser} />;
  // The key wipes everything on screen when a different person signs in.
  return <Tracker key={user.id} user={user} onSignOut={signOut} />;
}
