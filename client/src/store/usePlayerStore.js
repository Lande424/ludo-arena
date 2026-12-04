import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AVATARS } from '@shared/game/constants.js';

const makeGuestId = () =>
  globalThis.crypto?.randomUUID?.() ?? `guest-${Math.random().toString(36).slice(2)}${Date.now()}`;

/** Guest identity, persisted so a refresh keeps the same player id (needed for reconnects). */
export const usePlayerStore = create(
  persist(
    (set) => ({
      playerId: makeGuestId(),
      name: '',
      avatar: AVATARS[0],
      setName: (name) => set({ name: name.slice(0, 16) }),
      setAvatar: (avatar) => set({ avatar }),
    }),
    { name: 'ludo-arena:player' },
  ),
);
