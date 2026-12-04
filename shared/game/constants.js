// Shared by the client (local mode) and the server (online mode).
// Pure data only - no DOM, no Node-specific APIs.

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const TOKENS_PER_PLAYER = 4;
export const ROOM_CODE_LENGTH = 5;
// No 0/O/1/I to avoid confusion when reading a code aloud.
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const COLORS = {
  red: { id: 'red', label: 'Red', hex: '#ff4d5e' },
  green: { id: 'green', label: 'Green', hex: '#2fd37a' },
  yellow: { id: 'yellow', label: 'Yellow', hex: '#ffc83d' },
  blue: { id: 'blue', label: 'Blue', hex: '#3d8bff' },
};

// Clockwise board order. With fewer than 4 players, seats are chosen so
// players sit as far apart as possible (2 players face each other).
export const SEATS_BY_PLAYER_COUNT = {
  2: ['red', 'yellow'],
  3: ['red', 'green', 'yellow'],
  4: ['red', 'green', 'yellow', 'blue'],
};

export const AVATARS = ['🦊', '🐼', '🦁', '🐯', '🐸', '🐙', '🦄', '🐲', '🦉', '🐧', '🐳', '🦋'];

// ---------------------------------------------------------------------------
// Engine constants
// ---------------------------------------------------------------------------

/** Clockwise board order. Turn order always follows this order. */
export const COLOR_ORDER = ['red', 'green', 'yellow', 'blue'];

export const DICE_FACES = 6;

/**
 * Token "progress" model (relative to the token's own colour):
 *   -1       in the yard (not yet in play)
 *   0..50    on the shared 52-cell track (51 cells travelled; the cell just
 *            before the colour's own start square is skipped)
 *   51..55   in the colour's private home column (5 cells)
 *   56       finished (centre of the board)
 */
export const YARD = -1;
export const TRACK_LENGTH = 52;
export const LAST_TRACK_PROGRESS = 50;
export const FIRST_HOME_PROGRESS = 51;
export const FINISH_PROGRESS = 56;

/** Index on the 52-cell track where each colour enters the board. */
export const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 };

/** The star-marked safe cell sits this many cells after each start square. */
export const STAR_OFFSET_FROM_START = 8;
