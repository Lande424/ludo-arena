import test from 'node:test';
import assert from 'node:assert/strict';
import { getLegalMoves, findCaptures, checkSafeSquare, validateMove, moveToken, captureToken } from './moves.js';
import { getAbsoluteCell } from './board.js';
import { makeState, deepFreeze, Y, F } from './testHelpers.js';

const move = (opts) => makeState({ phase: 'move', turn: 'red', ...opts });

// ---- token entry -----------------------------------------------------------
test('a token leaves the yard only on a six, landing on its start square', () => {
  const s = move({ dice: 6 });
  const moves = getLegalMoves(s);
  assert.equal(moves.length, 4);
  assert.ok(moves.every((m) => m.enters && m.to === 0));
});

test('no token can leave the yard on 1-5 (default rules)', () => {
  for (const dice of [1, 2, 3, 4, 5]) assert.deepEqual(getLegalMoves(move({ dice })), []);
});

test('entryRolls is configurable', () => {
  const s = move({ dice: 1, rules: { entryRolls: [1, 6] } });
  assert.equal(getLegalMoves(s).length, 4);
});

// ---- movement --------------------------------------------------------------
test('on-track tokens advance by the dice value; yard tokens stay put on non-six', () => {
  const s = move({ dice: 3, tokens: { red: [10, Y, Y, Y] } });
  const moves = getLegalMoves(s);
  assert.deepEqual(moves.map((m) => [m.tokenIndex, m.from, m.to]), [[0, 10, 13]]);
});

test('finished tokens have no moves', () => {
  const s = move({ dice: 2, tokens: { red: [F, F, F, 20] } });
  assert.deepEqual(getLegalMoves(s).map((m) => m.tokenIndex), [3]);
});

test('tokens wrap around the shared track (blue crossing index 51 -> 0)', () => {
  const s = move({ dice: 5, turn: 'blue', colors: ['red', 'blue'], tokens: { blue: [10, Y, Y, Y] } });
  // blue progress 10 is abs 49; +5 -> progress 15 = abs (39+15)%52 = 2
  assert.equal(getAbsoluteCell('blue', 10), 49);
  assert.equal(getAbsoluteCell('blue', 15), 2);
  assert.equal(getLegalMoves(s)[0].to, 15);
});

test('moving into the home column and onto it with the right roll', () => {
  const s = move({ dice: 4, tokens: { red: [48, Y, Y, Y] } });
  assert.equal(getLegalMoves(s)[0].to, 52); // 48 + 4 -> home column cell 2
});

// ---- finishing -------------------------------------------------------------
test('exact roll finishes a token', () => {
  const m = getLegalMoves(move({ dice: 3, tokens: { red: [53, Y, Y, Y] } }))[0];
  assert.equal(m.to, 56);
  assert.ok(m.finishes);
});

test('overshooting the finish is illegal when exactRollToFinish is on', () => {
  assert.deepEqual(getLegalMoves(move({ dice: 4, tokens: { red: [53, Y, Y, Y] } })), []);
  assert.deepEqual(getLegalMoves(move({ dice: 6, tokens: { red: [51, F, F, F] } })), []); // other tokens finished, so nothing can enter
});

test('with exactRollToFinish off, overshoot lands on the finish', () => {
  const m = getLegalMoves(move({ dice: 6, tokens: { red: [53, Y, Y, Y] }, rules: { exactRollToFinish: false } }))[0];
  assert.equal(m.to, 56);
  assert.ok(m.finishes);
});

// ---- safe squares & captures ----------------------------------------------
test('checkSafeSquare: starts and stars are safe, others are not, rule can be disabled', () => {
  const on = makeState().rules;
  const off = makeState({ rules: { safeSquares: false } }).rules;
  for (const cell of [0, 13, 26, 39, 8, 21, 34, 47]) {
    assert.ok(checkSafeSquare(cell, on), `cell ${cell}`);
    assert.ok(!checkSafeSquare(cell, off));
  }
  for (const cell of [1, 7, 9, 12, 14, 30, 51]) assert.ok(!checkSafeSquare(cell, on), `cell ${cell}`);
});

test('landing on an unprotected opponent token captures it', () => {
  // red at progress 5 (abs 5); yellow at progress 28 => abs (26+28)%52 = 2... use abs 9: yellow progress 35
  const s = move({ dice: 4, tokens: { red: [5, Y, Y, Y], yellow: [35, Y, Y, Y] } });
  assert.equal(getAbsoluteCell('yellow', 35), 9);
  const m = getLegalMoves(s)[0];
  assert.deepEqual(m.captures, [{ playerId: 'yellow', tokenIndex: 0 }]);
});

test('tokens on safe cells cannot be captured', () => {
  // red moves 4 -> abs 8 (red star). yellow sits on abs 8 (progress 34).
  const s = move({ dice: 3, tokens: { red: [5, Y, Y, Y], yellow: [34, Y, Y, Y] } });
  assert.equal(getAbsoluteCell('yellow', 34), 8);
  assert.deepEqual(getLegalMoves(s)[0].captures, []);
});

test('safe squares rule off: the same landing captures', () => {
  const s = move({ dice: 3, tokens: { red: [5, Y, Y, Y], yellow: [34, Y, Y, Y] }, rules: { safeSquares: false } });
  assert.equal(getLegalMoves(s)[0].captures.length, 1);
});

test('a token can enter onto its start square even if an opponent sits there (safe)', () => {
  // yellow token at abs 0 = progress 26 (yellow start 26, +26 => 52%52=0)
  const s = move({ dice: 6, tokens: { yellow: [26, Y, Y, Y] } });
  assert.equal(getAbsoluteCell('yellow', 26), 0);
  const m = getLegalMoves(s)[0];
  assert.ok(m.enters);
  assert.deepEqual(m.captures, []);
});

test('own tokens are never captured and may stack', () => {
  const s = move({ dice: 4, tokens: { red: [5, 9, Y, Y] } });
  assert.deepEqual(getLegalMoves(s).find((m) => m.tokenIndex === 0).captures, []);
});

test('no capture in the home column or on the finish', () => {
  const s = move({ dice: 2, tokens: { red: [49, Y, Y, Y], yellow: [Y, Y, Y, Y] } });
  assert.deepEqual(getLegalMoves(s)[0].captures, []); // 49+2 = 51, home column
  assert.deepEqual(findCaptures(s, s.players[0], 53), []);
  assert.deepEqual(findCaptures(s, s.players[0], 56), []);
});

test('multiple opposing tokens on a cell are all captured (stackProtection off)', () => {
  const s = move({ dice: 4, tokens: { red: [5, Y, Y, Y], yellow: [35, 35, Y, Y] } });
  assert.equal(getLegalMoves(s)[0].captures.length, 2);
});

test('stackProtection: two tokens of one colour block capture', () => {
  const s = move({ dice: 4, tokens: { red: [5, Y, Y, Y], yellow: [35, 35, Y, Y] }, rules: { stackProtection: true } });
  assert.deepEqual(getLegalMoves(s)[0].captures, []);
  const single = move({ dice: 4, tokens: { red: [5, Y, Y, Y], yellow: [35, Y, Y, Y] }, rules: { stackProtection: true } });
  assert.equal(getLegalMoves(single)[0].captures.length, 1);
});

test('captures work across colours in a 4-player game', () => {
  const s = move({ colors: ['red', 'green', 'yellow', 'blue'], dice: 2, tokens: { red: [5, Y, Y, Y], blue: [Y, Y, Y, Y], green: [Y, Y, Y, Y], yellow: [33, Y, Y, Y] } });
  assert.equal(getAbsoluteCell('yellow', 33), 7);
  assert.deepEqual(getLegalMoves(s)[0].captures, [{ playerId: 'yellow', tokenIndex: 0 }]);
});

// ---- moveToken / captureToken ---------------------------------------------
test('moveToken applies the move, sends victims home and reports events', () => {
  const s = deepFreeze(move({ dice: 4, tokens: { red: [5, Y, Y, Y], yellow: [35, 20, Y, Y] } }));
  const { state, events } = moveToken(s, 0);
  assert.equal(state.players[0].tokens[0], 9);
  assert.deepEqual(state.players[1].tokens, [-1, 20, -1, -1]);
  assert.deepEqual(events.map((e) => e.type), ['moved', 'captured']);
  assert.equal(s.players[0].tokens[0], 5, 'input state untouched');
});

test('moveToken reports entry and token-finished events', () => {
  const entered = moveToken(move({ dice: 6 }), 2);
  assert.equal(entered.events[0].type, 'entered');
  assert.equal(entered.state.players[0].tokens[2], 0);
  const fin = moveToken(move({ dice: 3, tokens: { red: [53, Y, Y, Y] } }), 0);
  assert.deepEqual(fin.events.map((e) => e.type), ['moved', 'token-finished']);
});

test('moveToken throws on an illegal move; captureToken is pure', () => {
  assert.throws(() => moveToken(move({ dice: 3 }), 0), /Illegal move/);
  const s = deepFreeze(move({ tokens: { yellow: [10, 11, Y, Y] } }));
  const next = captureToken(s, { playerId: 'yellow', tokenIndex: 1 });
  assert.deepEqual(next.players[1].tokens, [10, -1, -1, -1]);
  assert.deepEqual(s.players[1].tokens, [10, 11, -1, -1]);
});

// ---- validateMove ----------------------------------------------------------
test('validateMove returns specific reasons and never throws', () => {
  const s = move({ dice: 3, tokens: { red: [10, Y, Y, Y] } });
  assert.deepEqual(validateMove(s, 'red', 0).valid, true);
  assert.equal(validateMove(s, 'yellow', 0).reason, 'NOT_YOUR_TURN');
  assert.equal(validateMove(s, 'red', 1).reason, 'ILLEGAL_MOVE');
  for (const bad of [-1, 4, 1.5, '0', null, undefined, NaN]) assert.equal(validateMove(s, 'red', bad).reason, 'INVALID_TOKEN');
  assert.equal(validateMove(makeState(), 'red', 0).reason, 'NOT_MOVE_PHASE');
  assert.equal(validateMove({ ...s, phase: 'finished' }, 'red', 0).reason, 'GAME_OVER');
});

test('getLegalMoves handles bad input safely', () => {
  const s = move({ dice: 6 });
  for (const d of [0, 7, null, 2.5, 'x']) assert.deepEqual(getLegalMoves(s, d), []);
  assert.deepEqual(getLegalMoves(s, 6, 9), []);
});
