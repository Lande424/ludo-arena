import { useState } from 'react';
import Button from '../common/Button.jsx';

export default function RoomCodeCard({ code }) {
  const [copied, setCopied] = useState(false);
  const inviteUrl = `${window.location.origin}/lobby/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable (insecure context) - the code is still visible */ }
  };

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'Join my Ludo Arena room', url: inviteUrl }); return; } catch { return; }
    }
    try { await navigator.clipboard.writeText(inviteUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* noop */ }
  };

  return (
    <div className="card roomcode">
      <span className="field__label">Room code</span>
      <div className="roomcode__code" aria-live="polite">{code}</div>
      <div className="row">
        <Button variant="secondary" onClick={copy}>{copied ? '✓ Copied' : 'Copy code'}</Button>
        <Button variant="secondary" onClick={share}>Share invite link</Button>
      </div>
    </div>
  );
}
