import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RULES, normalizeRules } from './rules.js';

test('defaults match standard Ludo', () => {
  const r = normalizeRules();
  assert.deepEqual(r.entryRolls, [6]);
  assert.equal(r.extraTurnOnSix, true);
  assert.equal(r.extraTurnOnCapture, true);
  assert.equal(r.maxConsecutiveSixes, 3);
  assert.equal(r.exactRollToFinish, true);
  assert.equal(r.safeSquares, true);
});

test('overrides merge onto defaults and result is frozen', () => {
  const r = normalizeRules({ extraTurnOnSix: false, entryRolls: [6, 1, 1] });
  assert.equal(r.extraTurnOnSix, false);
  assert.deepEqual(r.entryRolls, [1, 6]);
  assert.equal(r.extraTurnOnCapture, DEFAULT_RULES.extraTurnOnCapture);
  assert.ok(Object.isFrozen(r));
});

test('rejects unknown keys and bad values, reporting all problems', () => {
  assert.throws(() => normalizeRules({ cheat: true }), /unknown rule "cheat"/);
  assert.throws(() => normalizeRules({ entryRolls: [] }), /entryRolls/);
  assert.throws(() => normalizeRules({ entryRolls: [7] }), /entryRolls/);
  assert.throws(() => normalizeRules({ maxConsecutiveSixes: -1 }), /maxConsecutiveSixes/);
  assert.throws(() => normalizeRules({ turnTimeoutMs: 5 }), /turnTimeoutMs/);
  assert.throws(() => normalizeRules({ safeSquares: 'yes', cheat: 1 }), /safeSquares.*cheat/);
  assert.throws(() => normalizeRules(null), /must be an object/);
});

test('null timeout and a large timeout are accepted', () => {
  assert.equal(normalizeRules({ turnTimeoutMs: null }).turnTimeoutMs, null);
  assert.equal(normalizeRules({ turnTimeoutMs: 30000 }).turnTimeoutMs, 30000);
});
