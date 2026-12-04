import { create } from 'zustand';

export const useUiStore = create((set) => ({
  howToOpen: false,
  openHowTo: () => set({ howToOpen: true }),
  closeHowTo: () => set({ howToOpen: false }),
}));
