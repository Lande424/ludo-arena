import { COLORS } from '@shared/game/constants.js';

function describeEvents(events, players) {
  if (!events || !events.length) return null;
  const byId = Object.fromEntries(players.map((p) => [p.id, p]));
  const nameOf = (id) => byId[id]?.name || 'Player';
  const colorOf = (id) => byId[id]?.color || 'yellow';

  for (const e of events) {
    if (e.type === 'game-over') {
      return { text: `🏆 ${nameOf(e.winnerId)} wins the match!`, color: colorOf(e.winnerId), tone: 'win' };
    }
  }
  const capture = events.find((e) => e.type === 'captured');
  if (capture) {
    return {
      text: `💥 ${nameOf(capture.by)} captured ${nameOf(capture.victim)}! Extra turn!`,
      color: colorOf(capture.by),
      tone: 'capture',
    };
  }
  const tooMany = events.find((e) => e.type === 'too-many-sixes');
  if (tooMany) {
    return {
      text: `😅 ${nameOf(tooMany.playerId)} rolled three 6s — turn passed!`,
      color: colorOf(tooMany.playerId),
      tone: 'warn',
    };
  }
  const finished = events.find((e) => e.type === 'token-finished');
  if (finished) {
    const extra = events.some((e) => e.type === 'extra-turn');
    return {
      text: `⭐ ${nameOf(finished.playerId)} brought a piece home!${extra ? ' Extra turn!' : ''}`,
      color: colorOf(finished.playerId),
      tone: 'finish',
    };
  }
  const noMoves = events.find((e) => e.type === 'no-moves');
  if (noMoves) {
    return {
      text: `${nameOf(noMoves.playerId)} rolled ${noMoves.value} — no legal moves.`,
      color: colorOf(noMoves.playerId),
      tone: 'info',
    };
  }
  const entered = events.find((e) => e.type === 'entered');
  if (entered) {
    return {
      text: `🚀 ${nameOf(entered.playerId)} entered the board! Extra roll!`,
      color: colorOf(entered.playerId),
      tone: 'info',
    };
  }
  const extra = events.find((e) => e.type === 'extra-turn');
  if (extra) {
    return {
      text: `🎲 ${nameOf(extra.playerId)} earned an extra turn (${extra.reason})!`,
      color: colorOf(extra.playerId),
      tone: 'info',
    };
  }
  const rolled = events.find((e) => e.type === 'rolled');
  if (rolled) {
    return {
      text: `${nameOf(rolled.playerId)} rolled a ${rolled.value}. Pick a glowing piece.`,
      color: colorOf(rolled.playerId),
      tone: 'info',
    };
  }
  return null;
}

export default function EventBanner({ events, players, fallbackText }) {
  const info = describeEvents(events, players);
  const accent = info ? COLORS[info.color]?.hex : undefined;
  return (
    <div
      className={`event-banner ${info ? `event-banner--${info.tone}` : ''}`}
      style={accent ? { '--event-color': accent } : undefined}
      role="status"
      aria-live="polite"
    >
      {info ? info.text : fallbackText}
    </div>
  );
}
