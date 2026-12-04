import { DICE_FACES } from './constants.js';

/**
 * Every rule variation lives here - nothing is hard-coded in the engine.
 * See docs/GAME_RULES.md for the human-readable description.
 */
export const DEFAULT_RULES = Object.freeze({
  /** Dice values that bring a token out of the yard. */
  entryRolls: Object.freeze([6]),
  /** Rolling a six grants another roll (after the move is made). */
  extraTurnOnSix: true,
  /** Capturing an opponent token grants another roll. */
  extraTurnOnCapture: true,
  /** Bringing a token to the finish grants another roll. */
  extraTurnOnFinish: false,
  /** Rolling this many sixes in a row forfeits the turn. 0 disables the rule. */
  maxConsecutiveSixes: 3,
  /** Start squares and star squares cannot be captured on. */
  safeSquares: true,
  /** A token must roll the exact number to finish; otherwise overshoot finishes it. */
  exactRollToFinish: true,
  /** Two or more tokens of one colour on a cell cannot be captured. */
  stackProtection: false,
  /** true: game ends when the first player finishes. false: play on until one player is left. */
  endOnFirstWinner: true,
  /** Per-turn time limit in ms for the server/UI to enforce (the engine itself has no clock). null = none. */
  turnTimeoutMs: null,
});

const isBool = (v) => typeof v === 'boolean';

const VALIDATORS = {
  entryRolls: (v) =>
    Array.isArray(v) && v.length > 0 && v.every((n) => Number.isInteger(n) && n >= 1 && n <= DICE_FACES),
  extraTurnOnSix: isBool,
  extraTurnOnCapture: isBool,
  extraTurnOnFinish: isBool,
  maxConsecutiveSixes: (v) => Number.isInteger(v) && v >= 0 && v <= 10,
  safeSquares: isBool,
  exactRollToFinish: isBool,
  stackProtection: isBool,
  endOnFirstWinner: isBool,
  turnTimeoutMs: (v) => v === null || (Number.isInteger(v) && v >= 1000),
};

/**
 * Merge overrides onto the defaults and validate. Throws RangeError listing
 * every problem, so a bad client-supplied config can never reach the engine.
 */
export function normalizeRules(overrides = {}) {
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new RangeError('rules must be an object');
  }
  const errors = [];
  for (const key of Object.keys(overrides)) {
    if (!(key in VALIDATORS)) errors.push(`unknown rule "${key}"`);
    else if (!VALIDATORS[key](overrides[key])) errors.push(`invalid value for "${key}"`);
  }
  if (errors.length) throw new RangeError(`Invalid rules: ${errors.join('; ')}`);

  const merged = { ...DEFAULT_RULES, ...overrides };
  merged.entryRolls = [...new Set(merged.entryRolls)].sort((a, b) => a - b);
  return Object.freeze(merged);
}
