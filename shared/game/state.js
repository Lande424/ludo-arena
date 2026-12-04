import {
  COLOR_ORDER, COLORS, FINISH_PROGRESS, MAX_PLAYERS, MIN_PLAYERS, TOKENS_PER_PLAYER, YARD,
} from './constants.js';
import { normalizeRules } from './rules.js';

export const PHASES = Object.freeze({ ROLL: 'roll', MOVE: 'move', FINISHED: 'finished' });

export function createPlayer({ id, name, color, avatar = '', isBot = false }) {
  if (typeof id !== 'string' || !id) throw new TypeError('player id must be a non-empty string');
  if (typeof name !== 'string' || !name.trim()) throw new TypeError('player name is required');
  if (!(color in COLORS)) throw new RangeError(`unknown colour "${color}"`);
  return {
    id,
    name: name.trim().slice(0, 16),
    color,
    avatar: String(avatar).slice(0, 8),
    isBot: Boolean(isBot),
    tokens: Array.from({ length: TOKENS_PER_PLAYER }, () => YARD),
  };
}

/**
 * Build a fresh game. Players are re-ordered clockwise (red, green, yellow, blue),
 * which is also the turn order. The first player in that order starts.
 * Deterministic: no randomness here (shuffle seats before calling if you want that).
 */
export function createInitialGameState({ players, rules } = {}) {
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new RangeError(`a game needs ${MIN_PLAYERS}-${MAX_PLAYERS} players`);
  }
  const built = players.map(createPlayer);
  if (new Set(built.map((p) => p.id)).size !== built.length) throw new RangeError('player ids must be unique');
  if (new Set(built.map((p) => p.color)).size !== built.length) throw new RangeError('player colours must be unique');
  built.sort((a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color));

  return {
    version: 1,
    rules: normalizeRules(rules),
    players: built,
    turnIndex: 0,
    phase: PHASES.ROLL,
    dice: null, //            pending roll the player must now move with (phase "move"), else null
    lastRoll: null, //        { playerId, value } of the most recent roll, for display
    consecutiveSixes: 0,
    turnNumber: 1,
    ranking: [], //           player ids in finishing order
    winnerId: null,
  };
}

export const getCurrentPlayer = (state) => state.players[state.turnIndex];

export const hasPlayerFinished = (player) => player.tokens.every((t) => t === FINISH_PROGRESS);

/** Structural sanity check. The server runs this on any state it loads or restores. */
export function validateGameState(state) {
  const errors = [];
  const fail = (m) => errors.push(m);
  if (!state || typeof state !== 'object') return { valid: false, errors: ['state must be an object'] };

  if (state.version !== 1) fail('unsupported version');
  const { players } = state;
  if (!Array.isArray(players) || players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    fail('invalid player count');
    return { valid: false, errors };
  }

  const colors = players.map((p) => p.color);
  if (new Set(colors).size !== colors.length || colors.some((c) => !COLOR_ORDER.includes(c))) fail('invalid or duplicate colours');
  if (colors.some((c, i) => i > 0 && COLOR_ORDER.indexOf(c) < COLOR_ORDER.indexOf(colors[i - 1]))) fail('players not in clockwise order');
  if (new Set(players.map((p) => p.id)).size !== players.length) fail('duplicate player ids');

  for (const p of players) {
    const ok = Array.isArray(p.tokens) && p.tokens.length === TOKENS_PER_PLAYER
      && p.tokens.every((t) => Number.isInteger(t) && t >= YARD && t <= FINISH_PROGRESS);
    if (!ok) fail(`invalid tokens for ${p.id}`);
  }

  if (!Number.isInteger(state.turnIndex) || state.turnIndex < 0 || state.turnIndex >= players.length) fail('invalid turnIndex');
  if (!Object.values(PHASES).includes(state.phase)) fail('invalid phase');
  if (state.phase === PHASES.MOVE && !(Number.isInteger(state.dice) && state.dice >= 1 && state.dice <= 6)) fail('move phase requires a dice value');
  if (state.phase === PHASES.ROLL && state.dice !== null) fail('roll phase must not hold a dice value');
  if (!Number.isInteger(state.consecutiveSixes) || state.consecutiveSixes < 0) fail('invalid consecutiveSixes');

  const ids = new Set(players.map((p) => p.id));
  if (!Array.isArray(state.ranking) || state.ranking.some((id) => !ids.has(id)) || new Set(state.ranking).size !== state.ranking.length) fail('invalid ranking');
  if (state.phase === PHASES.FINISHED) {
    if (!state.winnerId || state.winnerId !== state.ranking[0]) fail('finished game must have winnerId = ranking[0]');
  } else if (state.winnerId !== null) {
    fail('unfinished game must not have a winner');
  }
  if (state.phase !== PHASES.FINISHED && players[state.turnIndex] && hasPlayerFinished(players[state.turnIndex])) {
    fail('turn belongs to a player who has already finished');
  }
  return { valid: errors.length === 0, errors };
}
