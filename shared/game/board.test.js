import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRACK_CELLS, HOME_COLUMN_CELLS, FINISH_CELL, YARD_SLOTS, SAFE_CELLS,
  getAbsoluteCell, getGridCell, getTokenZone, getTokenCoords,
} from './board.js';
import { COLOR_ORDER, START_INDEX, TRACK_LENGTH } from './constants.js';

const dist = (a, b) => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

test('track has 52 unique cells on the 15x15 grid', () => {
  assert.equal(TRACK_CELLS.length, TRACK_LENGTH);
  const keys = new Set(TRACK_CELLS.map((c) => `${c.row},${c.col}`));
  assert.equal(keys.size, TRACK_LENGTH);
  for (const c of TRACK_CELLS) {
    assert.ok(c.row >= 0 && c.row < 15 && c.col >= 0 && c.col < 15);
  }
});

test('consecutive track cells are adjacent; the only diagonal steps are the 4 inner corners', () => {
  const diagonalSteps = [];
  for (let i = 0; i < TRACK_LENGTH; i += 1) {
    const a = TRACK_CELLS[i];
    const b = TRACK_CELLS[(i + 1) % TRACK_LENGTH];
    assert.equal(Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col)), 1, `cells ${i} -> ${i + 1}`);
    if (dist(a, b) === 2) diagonalSteps.push(i);
  }
  // The track cuts across each inner corner of the centre square, as on a real board.
  assert.deepEqual(diagonalSteps, [4, 17, 30, 43]);
});

test('start squares sit where each colour enters', () => {
  assert.deepEqual(TRACK_CELLS[START_INDEX.red], { row: 6, col: 1 });
  assert.deepEqual(TRACK_CELLS[START_INDEX.green], { row: 1, col: 8 });
  assert.deepEqual(TRACK_CELLS[START_INDEX.yellow], { row: 8, col: 13 });
  assert.deepEqual(TRACK_CELLS[START_INDEX.blue], { row: 13, col: 6 });
});

test('safe cells are the 4 start squares and the 4 star squares', () => {
  assert.equal(SAFE_CELLS.size, 8);
  for (const c of COLOR_ORDER) {
    assert.ok(SAFE_CELLS.has(START_INDEX[c]));
    assert.ok(SAFE_CELLS.has((START_INDEX[c] + 8) % TRACK_LENGTH));
  }
});

test('home column connects the last track cell to the centre for every colour', () => {
  for (const color of COLOR_ORDER) {
    const lastTrack = getGridCell(color, 50);
    const column = HOME_COLUMN_CELLS[color];
    assert.equal(column.length, 5);
    assert.equal(dist(lastTrack, column[0]), 1, `${color}: track end -> column`);
    for (let i = 0; i < 4; i += 1) assert.equal(dist(column[i], column[i + 1]), 1);
    assert.equal(dist(column[4], FINISH_CELL[color]), 1, `${color}: column -> centre`);
  }
});

test('home column cells never overlap the shared track', () => {
  const track = new Set(TRACK_CELLS.map((c) => `${c.row},${c.col}`));
  for (const color of COLOR_ORDER) {
    for (const c of HOME_COLUMN_CELLS[color]) assert.ok(!track.has(`${c.row},${c.col}`));
  }
});

test('getAbsoluteCell wraps around the track and is null off-track', () => {
  assert.equal(getAbsoluteCell('red', 0), 0);
  assert.equal(getAbsoluteCell('green', 0), 13);
  assert.equal(getAbsoluteCell('blue', 20), (39 + 20) % 52);
  assert.equal(getAbsoluteCell('red', -1), null);
  assert.equal(getAbsoluteCell('red', 51), null);
  assert.equal(getAbsoluteCell('red', 56), null);
});

test('red skips the cell right before its start (relative 50 is track index 50)', () => {
  assert.equal(getAbsoluteCell('red', 50), 50);
  assert.equal(getAbsoluteCell('yellow', 50), (26 + 50) % 52);
});

test('getTokenZone classifies every progress value', () => {
  assert.equal(getTokenZone(-1), 'yard');
  assert.equal(getTokenZone(0), 'track');
  assert.equal(getTokenZone(50), 'track');
  assert.equal(getTokenZone(51), 'home-column');
  assert.equal(getTokenZone(55), 'home-column');
  assert.equal(getTokenZone(56), 'finish');
});

test('getTokenCoords handles yard, track and finish', () => {
  assert.deepEqual(getTokenCoords('red', -1, 0), YARD_SLOTS.red[0]);
  assert.deepEqual(getTokenCoords('red', 0), { x: 1.5, y: 6.5 });
  assert.deepEqual(getTokenCoords('green', 56), { x: 7.5, y: 6.5 });
});

test('yard slots are 4 per colour and distinct', () => {
  for (const color of COLOR_ORDER) {
    assert.equal(new Set(YARD_SLOTS[color].map((s) => `${s.x},${s.y}`)).size, 4);
  }
});
