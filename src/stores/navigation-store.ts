import { create } from "zustand";

interface NavigationState {
  /** True from the moment a page change starts until the new URL is shown. */
  navigating: boolean;
  start: () => void;
  stop: () => void;
}

export const useNavigationStore = create<NavigationState>()((set) => ({
  navigating: false,
  start: () => set({ navigating: true }),
  stop: () => set({ navigating: false }),
}));

/** Call right before `router.push`/`router.replace` so the page loader shows during the change. */
export const startNavigation = () => useNavigationStore.getState().start();
