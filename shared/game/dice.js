import { DICE_FACES } from './constants.js';

/** Uniform integer in [0, n) from the platform CSPRNG (browser + Node), falling back to Math.random. */
function secureInt(n) {
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    // Rejection sampling avoids modulo bias.
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do { c.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }
  return Math.floor(Math.random() * n);
}

/**
 * Roll one six-sided die. Pass an `rng` returning [0,1) for deterministic tests/replays.
 * The ONLINE SERVER must call this itself - never accept a dice value from a client.
 */
export function rollDice(rng) {
  if (typeof rng === 'function') {
    const r = rng();
    if (!(r >= 0 && r < 1)) throw new RangeError('rng must return a number in [0, 1)');
    return Math.floor(r * DICE_FACES) + 1;
  }
  return secureInt(DICE_FACES) + 1;
}

export function isValidDiceValue(v) {
  return Number.isInteger(v) && v >= 1 && v <= DICE_FACES;
}

/** Small seeded PRNG (mulberry32) for tests, simulations and replays. */
export function createSeededRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
