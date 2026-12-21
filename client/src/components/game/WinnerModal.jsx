import { useEffect, useRef } from 'react';
import Avatar from '../common/Avatar.jsx';
import Button from '../common/Button.jsx';
import { COLORS } from '@shared/game/constants.js';

const MEDALS = ['🥇', '🥈', '🥉', '4️⃣'];

export default function WinnerModal({
  open,
  players = [],
  ranking = [],
  onPlayAgain,
  onLeave,
  canRestart = true,
  restartLabel = 'Play again',
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
  }, [open]);

  if (!open) return null;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const ordered = [
    ...ranking.map((id) => byId[id]).filter(Boolean),
    ...players.filter((p) => !ranking.includes(p.id)),
  ];
  const winner = ordered[0];

  return (
    <dialog
      ref={dialogRef}
      className="winner-dialog card"
      aria-labelledby="winner-title"
      onCancel={(e) => e.preventDefault()}
    >
      <div className="winner-dialog__head">
        <span className="winner-dialog__trophy" aria-hidden="true">🏆</span>
        <h2 id="winner-title">{winner ? `${winner.name} wins!` : 'Game over!'}</h2>
        {winner && (
          <p className="winner-dialog__sub" style={{ color: COLORS[winner.color]?.hex }}>
            {COLORS[winner.color]?.label} takes the crown
          </p>
        )}
      </div>

      <ol className="winner-list">
        {ordered.map((p, idx) => (
          <li key={p.id} className="winner-list__item" style={{ '--seat': COLORS[p.color].hex }}>
            <span className="winner-list__medal" aria-hidden="true">{MEDALS[idx] || `#${idx + 1}`}</span>
            <Avatar emoji={p.avatar || '🎲'} size="sm" ringColor={COLORS[p.color].hex} />
            <strong>{p.name}</strong>
            <span className="winner-list__color">{COLORS[p.color].label}</span>
          </li>
        ))}
      </ol>

      <div className="row winner-dialog__actions">
        {canRestart ? (
          <Button variant="primary" size="lg" onClick={onPlayAgain}>{restartLabel}</Button>
        ) : (
          <span className="winner-dialog__wait">Waiting for host to start a rematch…</span>
        )}
        <Button variant="secondary" onClick={onLeave}>Back to home</Button>
      </div>
    </dialog>
  );
}
