import { create } from 'zustand';
import { MAX_PLAYERS, MIN_PLAYERS, SEATS_BY_PLAYER_COUNT } from '@shared/game/constants.js';

const defaultNames = Array.from({ length: MAX_PLAYERS }, (_, i) => `Player ${i + 1}`);

/** Configuration for a local (hot-seat) match, consumed by the Game page. */
export const useSetupStore = create((set, get) => ({
  playerCount: 4,
  names: defaultNames,
  autoMoveSingle: true,
  soundEnabled: true,
  rules: {
    stackProtection: false,
    exactRollToFinish: true,
    endOnFirstWinner: true,
  },
  setPlayerCount: (n) => set({ playerCount: Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, n)) }),
  setName: (index, name) =>
    set((s) => ({ names: s.names.map((n, i) => (i === index ? name.slice(0, 16) : n)) })),
  setAutoMoveSingle: (v) => set({ autoMoveSingle: Boolean(v) }),
  setSoundEnabled: (v) => set({ soundEnabled: Boolean(v) }),
  setRule: (key, value) => set((s) => ({ rules: { ...s.rules, [key]: value } })),
  /** Seats in play with their colour, derived from the player count. */
  getLocalPlayers: () => {
    const { playerCount, names } = get();
    return SEATS_BY_PLAYER_COUNT[playerCount].map((color, i) => ({
      color,
      name: names[i].trim() || `Player ${i + 1}`,
    }));
  },
}));
