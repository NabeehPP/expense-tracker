async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, options);
  } catch {
    throw new Error("Can't reach the server. Check that the API is running.");
  }
  if (res.status === 204) return null;
  // The session has ended: tell the app to show the sign-in screen.
  if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('signed-out'));
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new Error(data?.error || "Can't reach the server. Check that the API is running.");
  }
  return data;
}

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  config: () => request('/auth/config'),
  me: () => request('/auth/me'),
  googleSignIn: (credential) => request('/auth/google', json('POST', { credential })),
  demoSignIn: () => request('/auth/demo', { method: 'POST' }),
  signOut: () => request('/auth/logout', { method: 'POST' }),
  deleteMyData: () => request('/auth/my-data', { method: 'DELETE' }),
  list: () => request('/expenses'),
  create: (expense) => request('/expenses', json('POST', expense)),
  remove: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),
  settle: (expenseId, splitId, settled) =>
    request(`/expenses/${expenseId}/splits/${splitId}`, json('PATCH', { settled })),
  split: (id, body) => request(`/expenses/${id}/split`, json('PUT', body)),
  scan: (file) => {
    const form = new FormData();
    form.append('receipt', file);
    return request('/receipts/scan', { method: 'POST', body: form });
  },
};
