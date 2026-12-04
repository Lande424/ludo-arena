import { createInitialGameState, PHASES } from './state.js';

/** Build a state in an exact position for tests. tokens: { red: [..4 progress values..] } */
export function makeState({
  colors = ['red', 'yellow'], tokens = {}, turn, phase = PHASES.ROLL, dice = null, rules, consecutiveSixes = 0,
} = {}) {
  const state = createInitialGameState({
    players: colors.map((color) => ({ id: color, name: color, color })),
    rules,
  });
  for (const p of state.players) if (tokens[p.color]) p.tokens = [...tokens[p.color]];
  if (turn) state.turnIndex = state.players.findIndex((p) => p.color === turn);
  state.phase = phase;
  state.dice = dice;
  state.consecutiveSixes = consecutiveSixes;
  return state;
}

export function deepFreeze(o) {
  Object.freeze(o);
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return o;
}

export const Y = -1; // yard
export const F = 56; // finished
