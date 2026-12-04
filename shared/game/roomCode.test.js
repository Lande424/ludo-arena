import test from 'node:test';
import assert from 'node:assert/strict';
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from './roomCode.js';
import { ROOM_CODE_LENGTH } from './constants.js';

test('generateRoomCode returns a valid code of the right length', () => {
  const code = generateRoomCode();
  assert.equal(code.length, ROOM_CODE_LENGTH);
  assert.ok(isValidRoomCode(code));
});

test('generateRoomCode is deterministic with an injected RNG', () => {
  assert.equal(generateRoomCode(() => 0), 'AAAAA');
});

test('isValidRoomCode normalises case/whitespace and rejects ambiguous chars', () => {
  assert.ok(isValidRoomCode('  abc23 '));
  assert.equal(normalizeRoomCode(' ab c'), 'AB C');
  assert.ok(!isValidRoomCode('ABCD0')); // 0 not in alphabet
  assert.ok(!isValidRoomCode('ABCD')); // too short
  assert.ok(!isValidRoomCode(null));
});
