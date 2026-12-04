import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from './constants.js';

/**
 * Generate a short, readable room code. `random` is injectable for tests.
 * NOTE: for online play the server is the only source of truth for codes and
 * must re-roll on collision (done in Phase 4).
 */
export function generateRoomCode(random = Math.random) {
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    code += ROOM_CODE_ALPHABET[Math.floor(random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(input) {
  return String(input ?? '').trim().toUpperCase();
}

export function isValidRoomCode(input) {
  const code = normalizeRoomCode(input);
  if (code.length !== ROOM_CODE_LENGTH) return false;
  return [...code].every((ch) => ROOM_CODE_ALPHABET.includes(ch));
}
