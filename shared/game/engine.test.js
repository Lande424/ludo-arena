import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, nextPlayer, checkWinCondition, chooseAutoMove, getAutoAction } from './engine.js';
import { validateGameState } from './state.js';
import { createSeededRng } from './dice.js';
import { makeState, deepFreeze, Y, F } from './testHelpers.js';

const roll = (state, value, playerId = state.players[state.turnIndex].id) =>
  applyAction(state, { type: 'ROLL', playerId, value });
const mv = (state, tokenIndex, playerId = state.players[state.turnIndex].id) =>
  applyAction(state, { type: 'MOVE', playerId, tokenIndex });
const types = (r) => r.events.map((e) => e.type);
const cur = (s) => s.players[s.turnIndex].color;

// ---- ROLL ------------------------------------------------------------------
test('ROLL with a legal move enters the move phase and stores the dice', () => {
  const r = roll(makeState(), 6);
  assert.ok(r.ok);
  assert.equal(r.state.phase, 'move');
  assert.equal(r.state.dice, 6);
  assert.deepEqual(r.state.lastRoll, { playerId: 'red', value: 6 });
  assert.ok(validateGameState(r.state).valid);
});

test('ROLL with no legal move passes the turn (no six, all in yard)', () => {
  const r = roll(makeState(), 3);
  assert.ok(r.ok);
  assert.deepEqual(types(r), ['rolled', 'no-moves', 'turn-passed']);
  assert.equal(cur(r.state), 'yellow');
  assert.equal(r.state.phase, 'roll');
  assert.equal(r.state.dice, null);
});

test('ROLL is rejected: wrong player, wrong phase, bad value, finished game', () => {
  const s = makeState();
  assert.equal(roll(s, 6, 'yellow').error.code, 'NOT_YOUR_TURN');
  assert.equal(roll(s, 7).error.code, 'INVALID_DICE');
  assert.equal(roll(s, 0).error.code, 'INVALID_DICE');
  assert.equal(roll(s, 2.5).error.code, 'INVALID_DICE');
  assert.equal(roll(s, '6').error.code, 'INVALID_DICE');
  const moving = roll(s, 6).state;
  assert.equal(roll(moving, 6).error.code, 'NOT_ROLL_PHASE', 'cannot roll twice before moving');
  assert.equal(roll({ ...s, phase: 'finished' }, 6).error.code, 'GAME_OVER');
});

// ---- MOVE ------------------------------------------------------------------
test('MOVE: entering with a six grants an extra turn', () => {
  const r = mv(roll(makeState(), 6).state, 0);
  assert.ok(r.ok);
  assert.equal(r.state.players[0].tokens[0], 0);
  assert.ok(types(r).includes('extra-turn'));
  assert.equal(cur(r.state), 'red');
  assert.equal(r.state.phase, 'roll');
});

test('MOVE: a normal move passes the turn', () => {
  const s = makeState({ tokens: { red: [10, Y, Y, Y] } });
  const r = mv(roll(s, 3).state, 0);
  assert.equal(r.state.players[0].tokens[0], 13);
  assert.equal(cur(r.state), 'yellow');
  assert.equal(r.state.consecutiveSixes, 0);
});

test('MOVE rejections: illegal token, not your turn, out-of-range, wrong phase', () => {
  const moving = roll(makeState({ tokens: { red: [10, Y, Y, Y] } }), 3).state;
  assert.equal(mv(moving, 1).error.code, 'ILLEGAL_MOVE');
  assert.equal(mv(moving, 0, 'yellow').error.code, 'NOT_YOUR_TURN');
  assert.equal(mv(moving, 9).error.code, 'INVALID_TOKEN');
  assert.equal(mv(makeState(), 0).error.code, 'NOT_MOVE_PHASE');
});

test('capture grants an extra turn by default and sends the victim home', () => {
  const s = makeState({ tokens: { red: [5, Y, Y, Y], yellow: [35, Y, Y, Y] } });
  const r = mv(roll(s, 4).state, 0);
  assert.deepEqual(types(r), ['moved', 'captured', 'extra-turn']);
  assert.equal(r.events[2].reason, 'capture');
  assert.equal(r.state.players[1].tokens[0], -1);
  assert.equal(cur(r.state), 'red');
});

test('extra-turn rules can be disabled individually', () => {
  const six = makeState({ rules: { extraTurnOnSix: false } });
  assert.equal(cur(mv(roll(six, 6).state, 0).state), 'yellow');
  const cap = makeState({ tokens: { red: [5, Y, Y, Y], yellow: [35, Y, Y, Y] }, rules: { extraTurnOnCapture: false } });
  const r = mv(roll(cap, 4).state, 0);
  assert.equal(cur(r.state), 'yellow');
  assert.ok(types(r).includes('captured'));
});

test('finishing a token: no extra turn by default, extra turn when enabled', () => {
  const base = { tokens: { red: [53, Y, Y, Y] } };
  const def = mv(roll(makeState(base), 3).state, 0);
  assert.ok(types(def).includes('token-finished'));
  assert.equal(cur(def.state), 'yellow');
  const bonus = mv(roll(makeState({ ...base, rules: { extraTurnOnFinish: true } }), 3).state, 0);
  assert.equal(cur(bonus.state), 'red');
  assert.equal(bonus.events.find((e) => e.type === 'extra-turn').reason, 'finish');
});

// ---- three sixes -----------------------------------------------------------
test('three consecutive sixes forfeit the turn', () => {
  let s = makeState({ tokens: { red: [10, Y, Y, Y] } });
  s = mv(roll(s, 6).state, 0).state; // six #1, token 10 -> 16, extra turn
  assert.equal(s.consecutiveSixes, 1);
  s = mv(roll(s, 6).state, 0).state; // six #2
  assert.equal(s.consecutiveSixes, 2);
  const r = roll(s, 6); // six #3 -> forfeit
  assert.deepEqual(types(r), ['rolled', 'too-many-sixes', 'turn-passed']);
  assert.equal(cur(r.state), 'yellow');
  assert.equal(r.state.consecutiveSixes, 0);
  assert.equal(r.state.players[0].tokens[0], 10 + 6 + 6, 'no third move was made');
});

test('a non-six resets the six streak; limit is configurable and can be disabled', () => {
  let s = makeState({ tokens: { red: [10, Y, Y, Y] } });
  s = mv(roll(s, 6).state, 0).state;
  s = roll(s, 2).state; // moves token, streak resets on roll
  assert.equal(s.consecutiveSixes, 0);

  const two = makeState({ tokens: { red: [10, Y, Y, Y] }, rules: { maxConsecutiveSixes: 2 } });
  const after = mv(roll(two, 6).state, 0).state;
  assert.equal(types(roll(after, 6)).includes('too-many-sixes'), true);

  const off = makeState({ tokens: { red: [10, Y, Y, Y] }, rules: { maxConsecutiveSixes: 0 } });
  let t = off;
  for (let i = 0; i < 5; i += 1) t = mv(roll(t, 6).state, 0).state;
  assert.equal(cur(t), 'red');
  assert.equal(t.players[0].tokens[0], 10 + 30);
});

// ---- winning ---------------------------------------------------------------
test('moving the last token home wins and ends the game', () => {
  const s = makeState({ tokens: { red: [F, F, F, 53] } });
  const r = mv(roll(s, 3).state, 3);
  assert.ok(types(r).includes('player-finished'));
  assert.equal(r.state.phase, 'finished');
  assert.equal(r.state.winnerId, 'red');
  assert.deepEqual(r.state.ranking, ['red', 'yellow']);
  assert.ok(validateGameState(r.state).valid);
  assert.equal(r.events.at(-1).type, 'game-over');
});

test('no extra turn after winning even when the final move was a six', () => {
  const s = makeState({ tokens: { red: [F, F, F, 50] } });
  const r = mv(roll(s, 6).state, 3);
  assert.equal(r.state.phase, 'finished');
});

test('after game over every action is rejected', () => {
  const done = mv(roll(makeState({ tokens: { red: [F, F, F, 53] } }), 3).state, 3).state;
  assert.equal(roll(done, 6).error.code, 'GAME_OVER');
  assert.equal(mv(done, 0).error.code, 'GAME_OVER');
  assert.equal(applyAction(done, { type: 'SKIP', playerId: 'red' }).error.code, 'GAME_OVER');
});

test('endOnFirstWinner=false keeps playing and ranks players until one is left', () => {
  const start = makeState({
    colors: ['red', 'green', 'yellow'],
    tokens: { red: [F, F, F, 53], green: [F, F, F, 53], yellow: [10, Y, Y, Y] },
    rules: { endOnFirstWinner: false },
  });
  let s = mv(roll(start, 3).state, 3).state; // red finishes
  assert.equal(s.phase, 'roll');
  assert.deepEqual(s.ranking, ['red']);
  assert.equal(cur(s), 'green', 'turn moves on');
  s = mv(roll(s, 3).state, 3).state; // green finishes -> only yellow left -> game over
  assert.equal(s.phase, 'finished');
  assert.deepEqual(s.ranking, ['red', 'green', 'yellow']);
  assert.equal(s.winnerId, 'red');
  assert.ok(validateGameState(s).valid);
});

test('turn rotation skips players who already finished', () => {
  const s = makeState({
    colors: ['red', 'green', 'yellow'],
    tokens: { green: [F, F, F, F] },
    turn: 'red',
  });
  assert.equal(nextPlayer(s), 2, 'green is skipped');
  assert.equal(nextPlayer(s, 2), 0, 'wraps around');
});

test('turn order is clockwise across 3 and 4 players', () => {
  let s = makeState({ colors: ['red', 'green', 'yellow', 'blue'] });
  const order = [];
  for (let i = 0; i < 5; i += 1) { order.push(cur(s)); s = roll(s, 3).state; }
  assert.deepEqual(order, ['red', 'green', 'yellow', 'blue', 'red']);
});

test('checkWinCondition requires all four tokens on the finish', () => {
  const s = makeState({ tokens: { red: [F, F, F, F], yellow: [F, F, F, 55] } });
  assert.ok(checkWinCondition(s.players[0]));
  assert.ok(!checkWinCondition(s.players[1]));
});

// ---- SKIP / auto / purity --------------------------------------------------
test('SKIP passes the turn only for the current player', () => {
  const s = makeState();
  const r = applyAction(s, { type: 'SKIP', playerId: 'red', reason: 'timeout' });
  assert.ok(r.ok);
  assert.equal(cur(r.state), 'yellow');
  assert.equal(r.events[0].reason, 'timeout');
  assert.equal(applyAction(s, { type: 'SKIP', playerId: 'yellow' }).error.code, 'NOT_YOUR_TURN');
  const moving = roll(makeState({ tokens: { red: [10, Y, Y, Y] } }), 3).state;
  assert.equal(cur(applyAction(moving, { type: 'SKIP', playerId: 'red' }).state), 'yellow', 'can skip mid-move on timeout');
});

test('unknown / malformed actions are rejected', () => {
  const s = makeState();
  for (const a of [null, undefined, 'ROLL', 5, {}, { type: 'CHEAT' }, { type: 'WIN', playerId: 'red' }]) {
    assert.equal(applyAction(s, a).ok, false);
  }
  assert.equal(applyAction(s, { type: 'CHEAT' }).error.code, 'UNKNOWN_ACTION');
});

test('applyAction never mutates its input and rejected actions change nothing', () => {
  const s = deepFreeze(makeState({ tokens: { red: [5, Y, Y, Y], yellow: [35, Y, Y, Y] } }));
  const snapshot = JSON.stringify(s);
  const moving = roll(s, 4);
  assert.equal(JSON.stringify(s), snapshot);
  mv(moving.state, 0);
  roll(s, 9);
  roll(s, 3, 'yellow');
  assert.equal(JSON.stringify(s), snapshot);
});

test('chooseAutoMove prefers finish > capture > enter > furthest', () => {
  const finishing = roll(makeState({ tokens: { red: [53, 10, Y, Y], yellow: [] } }), 3).state;
  assert.equal(chooseAutoMove(finishing), 0);
  const capturing = roll(makeState({ tokens: { red: [5, 40, Y, Y], yellow: [35, Y, Y, Y] } }), 4).state;
  assert.equal(chooseAutoMove(capturing), 0);
  const entering = roll(makeState({ tokens: { red: [10, Y, Y, Y] } }), 6).state;
  assert.equal(chooseAutoMove(entering), 1);
  const furthest = roll(makeState({ tokens: { red: [10, 30, Y, Y] } }), 2).state;
  assert.equal(chooseAutoMove(furthest), 1);
  assert.equal(chooseAutoMove(makeState({ phase: 'move', dice: 3 })), null);
});

test('getAutoAction rolls then moves for the current player, null when finished', () => {
  const rng = createSeededRng(7);
  const s = makeState({ tokens: { red: [10, Y, Y, Y] } });
  const a1 = getAutoAction(s, rng);
  assert.equal(a1.type, 'ROLL');
  assert.ok(a1.value >= 1 && a1.value <= 6);
  const moving = roll(s, 2).state;
  assert.deepEqual(getAutoAction(moving, rng), { type: 'MOVE', playerId: 'red', tokenIndex: 0 });
  assert.equal(getAutoAction({ ...s, phase: 'finished' }), null);
});
