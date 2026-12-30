import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { today } from '../format.js';
import ConfirmSlip from './ConfirmSlip.jsx';

const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const toDraft = (scan) => ({
  storeName: scan.storeName ?? '',
  date: scan.date || today(),
  dateGuessed: scan.date === '',
  category: scan.category ?? 'Other',
  totalAmount: scan.totalAmount ? String(scan.totalAmount) : '',
  items: (scan.items ?? []).map((i) => ({ id: crypto.randomUUID(), name: i.name, amount: String(i.price) })),
  taxes: (scan.taxes ?? []).map((t) => ({ id: crypto.randomUUID(), name: t.name, amount: String(t.amount) })),
});

export default function Scanner({ recent, onSaved }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [draft, setDraft] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [message, setMessage] = useState({ text: '', bad: false });

  useEffect(() => {
    if (!file) return setPreview('');
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(next) {
    if (!next || scanning) return;
    if (!TYPES.includes(next.type)) return setMessage({ text: 'Upload a JPG, PNG or WebP image.', bad: true });
    if (next.size > 10 * 1024 * 1024) return setMessage({ text: 'That photo is over 10 MB.', bad: true });
    setFile(next);
    setDraft(null);
    setMessage({ text: '', bad: false });
  }

  async function scan() {
    setScanning(true);
    setMessage({ text: '', bad: false });
    try {
      setDraft(toDraft(await api.scan(file)));
    } catch (e) {
      setMessage({ text: e.message, bad: true });
    } finally {
      setScanning(false);
    }
  }

  function reset(text = '') {
    setFile(null);
    setDraft(null);
    setMessage({ text, bad: false });
  }

  return (
    <div className="scanner">
      <label
        className={`dropzone ${dragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]); }}
      >
        <input className="sr-only" type="file" accept={TYPES.join(',')} disabled={scanning}
          onChange={(e) => { choose(e.target.files[0]); e.target.value = ''; }} />
        {preview ? (
          <>
            <span className={`preview ${scanning ? 'scanning' : ''}`}>
              <img src={preview} alt="Receipt you chose" />
            </span>
            <span className="muted">Choose a different photo</span>
          </>
        ) : (
          <>
            <svg className="art camera" viewBox="0 0 64 52" aria-hidden="true">
              <rect x="3" y="11" width="58" height="38" rx="8" fill="none" stroke="currentColor" strokeWidth="3" />
              <path d="M21 11l4-7h14l4 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="32" cy="30" r="10" fill="none" stroke="currentColor" strokeWidth="3" />
            </svg>
            <strong>Add a bill photo</strong>
            <span className="muted">Drop it here or click to browse. JPG, PNG or WebP.</span>
          </>
        )}
      </label>

      {file && !draft && (
        <button className="primary wide" onClick={scan} disabled={scanning}>
          {scanning ? 'Reading receipt...' : 'Scan Receipt'}
        </button>
      )}

      {!draft && !scanning && (
        <button className="link" onClick={() => { setDraft(toDraft({})); setMessage({ text: '', bad: false }); }}>
          Or type a bill in by hand
        </button>
      )}

      <p className={message.bad ? 'error' : 'notice'} role="status">{message.text}</p>

      {draft && (
        <ConfirmSlip draft={draft} setDraft={setDraft} recent={recent} onCancel={() => reset()}
          onSaved={(bill) => { onSaved(bill); reset(); }} />
      )}
    </div>
  );
}
