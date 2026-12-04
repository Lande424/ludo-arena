import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState, createPlayer, validateGameState, PHASES } from './state.js';
import { makeState } from './testHelpers.js';

const P = (id, color) => ({ id, name: id, color });

test('createInitialGameState: 4 tokens per player in the yard, roll phase, red first', () => {
  const s = createInitialGameState({ players: [P('a', 'blue'), P('b', 'red'), P('c', 'green')] });
  assert.deepEqual(s.players.map((p) => p.color), ['red', 'green', 'blue']); // clockwise order
  assert.ok(s.players.every((p) => p.tokens.length === 4 && p.tokens.every((t) => t === -1)));
  assert.equal(s.phase, PHASES.ROLL);
  assert.equal(s.turnIndex, 0);
  assert.equal(s.dice, null);
  assert.equal(s.winnerId, null);
  assert.ok(validateGameState(s).valid);
});

test('createInitialGameState rejects bad player sets', () => {
  assert.throws(() => createInitialGameState({ players: [P('a', 'red')] }), /2-4 players/);
  assert.throws(() => createInitialGameState({ players: [] }), /2-4 players/);
  assert.throws(() => createInitialGameState({ players: ['r', 'g', 'y', 'b', 'x'].map((c, i) => P(`p${i}`, c)) }), /2-4 players/);
  assert.throws(() => createInitialGameState({ players: [P('a', 'red'), P('a', 'blue')] }), /ids must be unique/);
  assert.throws(() => createInitialGameState({ players: [P('a', 'red'), P('b', 'red')] }), /colours must be unique/);
  assert.throws(() => createInitialGameState({ players: [P('a', 'red'), P('b', 'purple')] }), /unknown colour/);
  assert.throws(() => createInitialGameState({}), /2-4 players/);
});

test('createPlayer sanitises names and requires id/name', () => {
  assert.equal(createPlayer({ id: 'x', name: '  A very very long player name  ', color: 'red' }).name.length, 16);
  assert.throws(() => createPlayer({ id: '', name: 'a', color: 'red' }), TypeError);
  assert.throws(() => createPlayer({ id: 'x', name: '   ', color: 'red' }), TypeError);
});

test('rules passed to the game are validated', () => {
  assert.throws(() => createInitialGameState({ players: [P('a', 'red'), P('b', 'blue')], rules: { nope: 1 } }), /unknown rule/);
});

test('validateGameState catches corrupted states', () => {
  const bad = (mutate) => { const s = structuredClone(makeState()); mutate(s); return validateGameState(s); };
  assert.ok(!bad((s) => { s.players[0].tokens[0] = 57; }).valid);
  assert.ok(!bad((s) => { s.players[0].tokens = [0, 0, 0]; }).valid);
  assert.ok(!bad((s) => { s.turnIndex = 5; }).valid);
  assert.ok(!bad((s) => { s.phase = 'bogus'; }).valid);
  assert.ok(!bad((s) => { s.phase = 'move'; s.dice = null; }).valid);
  assert.ok(!bad((s) => { s.dice = 3; }).valid); // roll phase with a dice value
  assert.ok(!bad((s) => { s.players[1].id = s.players[0].id; }).valid);
  assert.ok(!bad((s) => { s.ranking = ['ghost']; }).valid);
  assert.ok(!bad((s) => { s.phase = 'finished'; }).valid); // finished without winner
  assert.ok(!validateGameState(null).valid);
  assert.ok(!validateGameState({ version: 1, players: [] }).valid);
});
