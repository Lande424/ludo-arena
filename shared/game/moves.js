import {
  FINISH_PROGRESS, LAST_TRACK_PROGRESS, YARD,
} from './constants.js';
import { SAFE_CELLS, getAbsoluteCell } from './board.js';
import { isValidDiceValue } from './dice.js';
import { PHASES, getCurrentPlayer } from './state.js';

/** True when a track cell protects whatever stands on it (and safe squares are enabled). */
export function checkSafeSquare(absoluteCell, rules) {
  return Boolean(rules.safeSquares) && SAFE_CELLS.has(absoluteCell);
}

/**
 * Opponent tokens that would be captured if `mover` lands on `toProgress`.
 * Nothing is captured on safe cells, in home columns, or on the finish; with
 * `stackProtection`, two+ tokens of one colour on a cell protect each other.
 */
export function findCaptures(state, mover, toProgress) {
  if (toProgress < 0 || toProgress > LAST_TRACK_PROGRESS) return [];
  const cell = getAbsoluteCell(mover.color, toProgress);
  if (checkSafeSquare(cell, state.rules)) return [];

  const victims = [];
  for (const other of state.players) {
    if (other.id === mover.id) continue;
    const here = [];
    other.tokens.forEach((progress, tokenIndex) => {
      if (getAbsoluteCell(other.color, progress) === cell) here.push({ playerId: other.id, tokenIndex });
    });
    if (state.rules.stackProtection && here.length >= 2) continue;
    victims.push(...here);
  }
  return victims;
}

/**
 * Every move the given player could make with `dice`.
 * A move is { tokenIndex, from, to, enters, finishes, captures }.
 */
export function getLegalMoves(state, dice = state.dice, playerIndex = state.turnIndex) {
  if (!isValidDiceValue(dice)) return [];
  const player = state.players[playerIndex];
  if (!player) return [];
  const { rules } = state;
  const moves = [];

  player.tokens.forEach((from, tokenIndex) => {
    let to;
    if (from === YARD) {
      if (!rules.entryRolls.includes(dice)) return;
      to = 0;
    } else if (from === FINISH_PROGRESS) {
      return;
    } else {
      to = from + dice;
      if (to > FINISH_PROGRESS) {
        if (rules.exactRollToFinish) return;
        to = FINISH_PROGRESS;
      }
    }
    moves.push({
      tokenIndex, from, to,
      enters: from === YARD,
      finishes: to === FINISH_PROGRESS,
      captures: findCaptures(state, player, to),
    });
  });
  return moves;
}

/**
 * Validate a MOVE request against the state. Never throws; returns
 * { valid, reason?, move? } so the server can reject with a clear code.
 */
export function validateMove(state, playerId, tokenIndex) {
  if (state.phase === PHASES.FINISHED) return { valid: false, reason: 'GAME_OVER' };
  if (state.phase !== PHASES.MOVE) return { valid: false, reason: 'NOT_MOVE_PHASE' };
  if (getCurrentPlayer(state).id !== playerId) return { valid: false, reason: 'NOT_YOUR_TURN' };
  if (!Number.isInteger(tokenIndex) || tokenIndex < 0 || tokenIndex >= 4) return { valid: false, reason: 'INVALID_TOKEN' };
  const move = getLegalMoves(state).find((m) => m.tokenIndex === tokenIndex);
  if (!move) return { valid: false, reason: 'ILLEGAL_MOVE' };
  return { valid: true, move };
}

/** Send one token back to its yard. Pure: returns a new state. */
export function captureToken(state, { playerId, tokenIndex }) {
  const next = structuredClone(state);
  const victim = next.players.find((p) => p.id === playerId);
  victim.tokens[tokenIndex] = YARD;
  return next;
}

/**
 * Apply a (legal) token move and any captures it causes. Pure: returns
 * { state, events, move }. Turn handling is NOT done here - see engine.js.
 */
export function moveToken(state, tokenIndex) {
  const move = getLegalMoves(state).find((m) => m.tokenIndex === tokenIndex);
  if (!move) throw new Error(`Illegal move: token ${tokenIndex}`);

  let next = structuredClone(state);
  const mover = getCurrentPlayer(next);
  mover.tokens[tokenIndex] = move.to;

  const events = [{
    type: move.enters ? 'entered' : 'moved',
    playerId: mover.id, tokenIndex, from: move.from, to: move.to,
  }];
  for (const victim of move.captures) {
    next = captureToken(next, victim);
    events.push({ type: 'captured', byPlayerId: mover.id, ...victim });
  }
  if (move.finishes) events.push({ type: 'token-finished', playerId: mover.id, tokenIndex });
  return { state: next, events, move };
}
