import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, getAutoAction } from './engine.js';
import { createInitialGameState, validateGameState } from './state.js';
import { createSeededRng } from './dice.js';
import { SEATS_BY_PLAYER_COUNT } from './constants.js';

const MAX_STEPS = 20000;

function playFullGame(playerCount, seed, rules) {
  const rng = createSeededRng(seed);
  let state = createInitialGameState({
    players: SEATS_BY_PLAYER_COUNT[playerCount].map((color) => ({ id: color, name: color, color })),
    rules,
  });
  let steps = 0;
  while (state.phase !== 'finished') {
    const action = getAutoAction(state, rng);
    const result = applyAction(state, action);
    assert.ok(result.ok, `seed ${seed}: engine rejected its own auto action ${JSON.stringify(action)}: ${result.error?.message}`);
    state = result.state;
    const check = validateGameState(state);
    assert.ok(check.valid, `seed ${seed} step ${steps}: ${check.errors.join(', ')}`);
    steps += 1;
    assert.ok(steps < MAX_STEPS, `seed ${seed}: game did not terminate`);
  }
  return { state, steps };
}

for (const count of [2, 3, 4]) {
  test(`${count}-player random games always terminate with a valid winner (200 seeded games)`, () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const { state } = playFullGame(count, seed);
      const winner = state.players.find((p) => p.id === state.winnerId);
      assert.ok(winner.tokens.every((t) => t === 56), 'winner has all tokens home');
      assert.equal(state.ranking[0], state.winnerId);
    }
  });
}

test('games terminate under alternative rule sets too', () => {
  const variants = [
    { exactRollToFinish: false },
    { safeSquares: false, stackProtection: true },
    { entryRolls: [1, 6], extraTurnOnFinish: true },
    { extraTurnOnSix: false, extraTurnOnCapture: false, maxConsecutiveSixes: 0 },
  ];
  for (const rules of variants) {
    for (let seed = 1; seed <= 40; seed += 1) playFullGame(4, seed, rules);
  }
});

test('full ranking mode produces a complete ranking of every player', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const { state } = playFullGame(4, seed, { endOnFirstWinner: false });
    assert.equal(state.ranking.length, 4);
    assert.equal(new Set(state.ranking).size, 4);
    assert.ok(state.players.filter((p) => p.tokens.every((t) => t === 56)).length >= 3);
  }
});

test('simulation is deterministic: same seed, same game', () => {
  const a = playFullGame(4, 99);
  const b = playFullGame(4, 99);
  assert.deepEqual(a.state, b.state);
  assert.equal(a.steps, b.steps);
});

test('conservation invariant: every player always has exactly 4 tokens, all in range', () => {
  const rng = createSeededRng(5);
  let state = createInitialGameState({ players: SEATS_BY_PLAYER_COUNT[4].map((c) => ({ id: c, name: c, color: c })) });
  for (let i = 0; i < 3000 && state.phase !== 'finished'; i += 1) {
    state = applyAction(state, getAutoAction(state, rng)).state;
    for (const p of state.players) {
      assert.equal(p.tokens.length, 4);
      assert.ok(p.tokens.every((t) => t >= -1 && t <= 56));
    }
  }
});
