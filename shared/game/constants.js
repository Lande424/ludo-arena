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
