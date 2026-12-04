import Avatar from '../common/Avatar.jsx';
import { COLORS, MAX_PLAYERS } from '@shared/game/constants.js';

export default function PlayerList({ players }) {
  const empty = Math.max(0, MAX_PLAYERS - players.length);
  return (
    <ul className="players" aria-label="Players in room">
      {players.map((p) => (
        <li key={p.id} className="card player">
          <Avatar emoji={p.avatar} ringColor={COLORS[p.color].hex} />
          <div className="player__info">
            <strong>{p.name}{p.isYou && ' (you)'}</strong>
            <span>{COLORS[p.color].label}{p.isHost && ' · Host'}</span>
          </div>
          <span className={`badge ${p.ready ? 'badge--ready' : ''}`}>{p.ready ? 'Ready' : 'Not ready'}</span>
        </li>
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <li key={`empty-${i}`} className="player player--empty">Waiting for player…</li>
      ))}
    </ul>
  );
}
