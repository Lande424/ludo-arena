import test from 'node:test';
import assert from 'node:assert/strict';
import { rollDice, isValidDiceValue, createSeededRng } from './dice.js';

test('rollDice maps an injected rng to 1..6 at the boundaries', () => {
  assert.equal(rollDice(() => 0), 1);
  assert.equal(rollDice(() => 0.1666), 1);
  assert.equal(rollDice(() => 0.1667), 2);
  assert.equal(rollDice(() => 0.9999999), 6);
});

test('rollDice rejects an rng that returns out-of-range values', () => {
  assert.throws(() => rollDice(() => 1), RangeError);
  assert.throws(() => rollDice(() => -0.1), RangeError);
  assert.throws(() => rollDice(() => NaN), RangeError);
});

test('default (crypto) rollDice only returns 1..6 and covers every face', () => {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 6000; i += 1) {
    const v = rollDice();
    assert.ok(Number.isInteger(v) && v >= 1 && v <= 6);
    counts[v] += 1;
  }
  for (let f = 1; f <= 6; f += 1) {
    assert.ok(counts[f] > 800 && counts[f] < 1200, `face ${f} appeared ${counts[f]} times`);
  }
});

test('seeded rng is deterministic and in [0,1)', () => {
  const a = createSeededRng(42);
  const b = createSeededRng(42);
  const seqA = Array.from({ length: 20 }, a);
  const seqB = Array.from({ length: 20 }, b);
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(seqA, Array.from({ length: 20 }, createSeededRng(43)));
});

test('isValidDiceValue', () => {
  for (const v of [1, 2, 3, 4, 5, 6]) assert.ok(isValidDiceValue(v));
  for (const v of [0, 7, -1, 3.5, '3', null, undefined, NaN]) assert.ok(!isValidDiceValue(v));
});
