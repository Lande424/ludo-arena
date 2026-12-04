import {
  COLOR_ORDER, FINISH_PROGRESS, FIRST_HOME_PROGRESS, LAST_TRACK_PROGRESS,
  START_INDEX, STAR_OFFSET_FROM_START, TRACK_LENGTH, YARD,
} from './constants.js';

/**
 * Board geometry on the standard 15x15 grid (row 0 = top, col 0 = left).
 * Layout: Red top-left, Green top-right, Yellow bottom-right, Blue bottom-left.
 * Tokens travel clockwise.
 */

function buildTrack() {
  const cells = [];
  const push = (row, col) => cells.push({ row, col });
  for (let c = 1; c <= 5; c += 1) push(6, c); //          left arm, top row  -> (red start is index 0)
  for (let r = 5; r >= 0; r -= 1) push(r, 6); //          up the top arm, left column
  push(0, 7); push(0, 8); //                              across the top
  for (let r = 1; r <= 5; r += 1) push(r, 8); //          down the top arm, right column (green start = 13)
  for (let c = 9; c <= 14; c += 1) push(6, c); //         right arm, top row
  push(7, 14); push(8, 14); //                            down the right edge
  for (let c = 13; c >= 9; c -= 1) push(8, c); //         right arm, bottom row (yellow start = 26)
  for (let r = 9; r <= 14; r += 1) push(r, 8); //         down the bottom arm, right column
  push(14, 7); push(14, 6); //                            across the bottom
  for (let r = 13; r >= 9; r -= 1) push(r, 6); //         up the bottom arm, left column (blue start = 39)
  for (let c = 5; c >= 0; c -= 1) push(8, c); //          left arm, bottom row
  push(7, 0); push(6, 0); //                              up the left edge
  return Object.freeze(cells.map((c) => Object.freeze(c)));
}

/** The 52 shared cells in travel order. Index = absolute cell id. */
export const TRACK_CELLS = buildTrack();

/** Each colour's private 5-cell home column, ordered from the track towards the centre. */
export const HOME_COLUMN_CELLS = Object.freeze({
  red: Object.freeze([1, 2, 3, 4, 5].map((c) => ({ row: 7, col: c }))),
  green: Object.freeze([1, 2, 3, 4, 5].map((r) => ({ row: r, col: 7 }))),
  yellow: Object.freeze([13, 12, 11, 10, 9].map((c) => ({ row: 7, col: c }))),
  blue: Object.freeze([13, 12, 11, 10, 9].map((r) => ({ row: r, col: 7 }))),
});

/** Centre-square cell each colour's finished tokens point at. */
export const FINISH_CELL = Object.freeze({
  red: { row: 7, col: 6 },
  green: { row: 6, col: 7 },
  yellow: { row: 7, col: 8 },
  blue: { row: 8, col: 7 },
});

/** Yard token slots as {x, y} centres in cell units (cell (r,c) has its centre at x=c+0.5, y=r+0.5). */
export const YARD_SLOTS = Object.freeze({
  red: [{ x: 2, y: 2 }, { x: 4, y: 2 }, { x: 2, y: 4 }, { x: 4, y: 4 }],
  green: [{ x: 11, y: 2 }, { x: 13, y: 2 }, { x: 11, y: 4 }, { x: 13, y: 4 }],
  yellow: [{ x: 11, y: 11 }, { x: 13, y: 11 }, { x: 11, y: 13 }, { x: 13, y: 13 }],
  blue: [{ x: 2, y: 11 }, { x: 4, y: 11 }, { x: 2, y: 13 }, { x: 4, y: 13 }],
});

/** Absolute track indices that are safe: every start square plus every star square. */
export const SAFE_CELLS = Object.freeze(
  new Set(
    COLOR_ORDER.flatMap((color) => [
      START_INDEX[color],
      (START_INDEX[color] + STAR_OFFSET_FROM_START) % TRACK_LENGTH,
    ]),
  ),
);

/** Zone a progress value belongs to. */
export function getTokenZone(progress) {
  if (progress === YARD) return 'yard';
  if (progress <= LAST_TRACK_PROGRESS) return 'track';
  if (progress < FINISH_PROGRESS) return 'home-column';
  return 'finish';
}

/** Absolute track index (0..51) for a token, or null if it is not on the shared track. */
export function getAbsoluteCell(color, progress) {
  if (getTokenZone(progress) !== 'track') return null;
  return (START_INDEX[color] + progress) % TRACK_LENGTH;
}

/** Grid cell {row, col} for a token that is on the track or in a home column, else null. */
export function getGridCell(color, progress) {
  const zone = getTokenZone(progress);
  if (zone === 'track') return TRACK_CELLS[getAbsoluteCell(color, progress)];
  if (zone === 'home-column') return HOME_COLUMN_CELLS[color][progress - FIRST_HOME_PROGRESS];
  if (zone === 'finish') return FINISH_CELL[color];
  return null;
}

/** Render position {x, y} in cell units for any token (yard slots use tokenIndex). */
export function getTokenCoords(color, progress, tokenIndex = 0) {
  if (progress === YARD) return YARD_SLOTS[color][tokenIndex];
  const { row, col } = getGridCell(color, progress);
  return { x: col + 0.5, y: row + 0.5 };
}
