import Avatar from '../common/Avatar.jsx';
import { COLORS, FINISH_PROGRESS } from '@shared/game/constants.js';

export default function PlayerPanel({
  players = [],
  turnIndex = 0,
  phase = 'roll',
  ranking = [],
  localPlayerId = null,
  presence = null,
}) {
  return (
    <ul className="game-players" aria-label="Players">
      {players.map((p, idx) => {
        const isTurn = phase !== 'finished' && idx === turnIndex;
        const finishedCount = p.tokens.filter((t) => t === FINISH_PROGRESS).length;
        const place = ranking.indexOf(p.id);
        const colorHex = COLORS[p.color].hex;
        const isYou = localPlayerId && p.id === localPlayerId;
        const online = presence ? presence[p.id] !== false : true;

        return (
          <li
            key={p.id}
            className={`card game-player ${isTurn ? 'is-turn' : ''} ${!online ? 'is-offline' : ''}`}
            style={{ '--seat': colorHex }}
          >
            <Avatar emoji={p.avatar || '🎲'} size="sm" ringColor={colorHex} />
            <div className="game-player__body">
              <div className="game-player__top">
                <strong className="game-player__name">
                  {p.name}
                  {isYou && <span className="game-player__tag">you</span>}
                </strong>
                {place >= 0 && (
                  <span className="game-player__rank">#{place + 1}</span>
                )}
                {isTurn && place < 0 && (
                  <span className="game-player__turn-pill">Turn</span>
                )}
              </div>
              <div className="game-player__meta">
                <span className="game-player__color">{COLORS[p.color].label}</span>
                <span className="game-player__pips" aria-label={`${finishedCount} of 4 finished`}>
                  {[0, 1, 2, 3].map((i) => (
                    <i key={i} className={i < finishedCount ? 'is-done' : ''} />
                  ))}
                </span>
                {presence && (
                  <span className={`conn-dot ${online ? 'is-on' : 'is-off'}`} title={online ? 'Connected' : 'Reconnecting'} />
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
