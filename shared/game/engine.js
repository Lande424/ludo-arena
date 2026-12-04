import { YARD } from './constants.js';
import { isValidDiceValue, rollDice } from './dice.js';
import { getLegalMoves, moveToken, validateMove } from './moves.js';
import { PHASES, getCurrentPlayer, hasPlayerFinished } from './state.js';

/**
 * The deterministic core: applyAction(state, action) -> { ok, state, events } | { ok:false, error }.
 *
 * Actions (all carry the acting playerId):
 *   { type: 'ROLL', playerId, value }       value must come from rollDice() on the TRUSTED side
 *   { type: 'MOVE', playerId, tokenIndex }
 *   { type: 'SKIP', playerId, reason }      forfeit the turn (timeout / disconnect)
 *
 * The input state is never mutated. Invalid actions return { ok:false, error:{ code, message } }
 * and never change anything, so servers can reject them safely.
 */

export function checkWinCondition(player) {
  return hasPlayerFinished(player);
}

/** Index of the next player (clockwise) who still has tokens to bring home; -1 if none. */
export function nextPlayer(state, fromIndex = state.turnIndex) {
  const n = state.players.length;
  for (let step = 1; step <= n; step += 1) {
    const idx = (fromIndex + step) % n;
    if (!hasPlayerFinished(state.players[idx])) return idx;
  }
  return -1;
}

const reject = (code, message) => ({ ok: false, error: { code, message } });

function passTurn(state, events) {
  const next = nextPlayer(state);
  events.push({
    type: 'turn-passed',
    from: state.players[state.turnIndex].id,
    to: state.players[next].id,
  });
  state.turnIndex = next;
  state.phase = PHASES.ROLL;
  state.dice = null;
  state.consecutiveSixes = 0;
  state.turnNumber += 1;
}

function applyRoll(state, { playerId, value }) {
  if (state.phase === PHASES.FINISHED) return reject('GAME_OVER', 'The game is over.');
  if (state.phase !== PHASES.ROLL) return reject('NOT_ROLL_PHASE', 'You must move a token before rolling again.');
  const current = getCurrentPlayer(state);
  if (current.id !== playerId) return reject('NOT_YOUR_TURN', 'It is not your turn.');
  if (!isValidDiceValue(value)) return reject('INVALID_DICE', 'Dice value must be an integer from 1 to 6.');

  const next = structuredClone(state);
  const events = [{ type: 'rolled', playerId, value }];
  next.lastRoll = { playerId, value };
  next.consecutiveSixes = value === 6 ? next.consecutiveSixes + 1 : 0;

  const { maxConsecutiveSixes } = next.rules;
  if (maxConsecutiveSixes > 0 && next.consecutiveSixes >= maxConsecutiveSixes) {
    events.push({ type: 'too-many-sixes', playerId });
    passTurn(next, events);
    return { ok: true, state: next, events };
  }

  next.dice = value;
  if (getLegalMoves(next).length === 0) {
    events.push({ type: 'no-moves', playerId, value });
    passTurn(next, events);
    return { ok: true, state: next, events };
  }
  next.phase = PHASES.MOVE;
  return { ok: true, state: next, events };
}

function applyMove(state, { playerId, tokenIndex }) {
  const check = validateMove(state, playerId, tokenIndex);
  if (!check.valid) return reject(check.reason, `Move rejected: ${check.reason}.`);

  const dice = state.dice;
  const { state: next, events, move } = moveToken(state, tokenIndex);
  const mover = getCurrentPlayer(next);
  const { rules } = next;

  let finishedPlayer = false;
  if (checkWinCondition(mover)) {
    finishedPlayer = true;
    next.ranking.push(mover.id);
    events.push({ type: 'player-finished', playerId: mover.id, place: next.ranking.length });
  }

  // Game end: first finisher (default) or when only one player is left in play.
  const stillPlaying = next.players.filter((p) => !hasPlayerFinished(p));
  if (finishedPlayer && (rules.endOnFirstWinner || stillPlaying.length <= 1)) {
    if (stillPlaying.length === 1) next.ranking.push(stillPlaying[0].id);
    next.phase = PHASES.FINISHED;
    next.dice = null;
    next.winnerId = next.ranking[0];
    events.push({ type: 'game-over', winnerId: next.winnerId, ranking: [...next.ranking] });
    return { ok: true, state: next, events };
  }

  const extraReason =
    (dice === 6 && rules.extraTurnOnSix && 'six')
    || (move.captures.length > 0 && rules.extraTurnOnCapture && 'capture')
    || (move.finishes && rules.extraTurnOnFinish && 'finish')
    || null;

  if (extraReason && !finishedPlayer) {
    events.push({ type: 'extra-turn', playerId, reason: extraReason });
    next.phase = PHASES.ROLL;
    next.dice = null;
    next.turnNumber += 1;
  } else {
    passTurn(next, events);
  }
  return { ok: true, state: next, events };
}


function applySkip(state, { playerId, reason }) {
  if (state.phase === PHASES.FINISHED) return reject('GAME_OVER', 'The game is over.');
  if (getCurrentPlayer(state).id !== playerId) return reject('NOT_YOUR_TURN', 'It is not your turn.');
  const next = structuredClone(state);
  const events = [{ type: 'skipped', playerId, reason: String(reason ?? 'skip').slice(0, 24) }];
  passTurn(next, events);
  return { ok: true, state: next, events };
}

export function applyAction(state, action) {
  if (!action || typeof action !== 'object') return reject('INVALID_ACTION', 'Action must be an object.');
  switch (action.type) {
    case 'ROLL': return applyRoll(state, action);
    case 'MOVE': return applyMove(state, action);
    case 'SKIP': return applySkip(state, action);
    default: return reject('UNKNOWN_ACTION', `Unknown action type "${String(action.type).slice(0, 20)}".`);
  }
}

/**
 * Pick a sensible token for the current roll (used for timeouts, bots, and
 * disconnected players). Priority: finish > capture > enter > furthest progress.
 */
export function chooseAutoMove(state) {
  const moves = getLegalMoves(state);
  if (moves.length === 0) return null;
  const score = (m) => (m.finishes ? 1000 : 0)
    + m.captures.length * 500
    + (m.enters ? 200 : 0)
    + (m.from === YARD ? 0 : m.to);
  return moves.reduce((best, m) => (score(m) > score(best) ? m : best)).tokenIndex;
}

/** The next action the current player should take automatically (null when the game is over). */
export function getAutoAction(state, rng) {
  if (state.phase === PHASES.FINISHED) return null;
  const { id } = getCurrentPlayer(state);
  if (state.phase === PHASES.ROLL) return { type: 'ROLL', playerId: id, value: rollDice(rng) };
  return { type: 'MOVE', playerId: id, tokenIndex: chooseAutoMove(state) };
}


