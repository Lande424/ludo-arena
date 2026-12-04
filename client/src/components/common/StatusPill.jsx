const LABELS = { online: 'Server online', offline: 'Server offline', connecting: 'Connecting…' };

export default function StatusPill({ status }) {
  return (
    <span className={`pill pill--${status}`} role="status">
      <span className="pill__dot" />{LABELS[status]}
    </span>
  );
}
