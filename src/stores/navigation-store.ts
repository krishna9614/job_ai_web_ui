import { create } from "zustand";

interface NavigationState {
  /** True from the moment a page change starts until the new URL is shown. */
  navigating: boolean;
  /** The current page has edits that leaving would discard; link clicks ask first. */
  unsaved: boolean;
  start: () => void;
  stop: () => void;
  setUnsaved: (unsaved: boolean) => void;
}

export const useNavigationStore = create<NavigationState>()((set) => ({
  navigating: false,
  unsaved: false,
  start: () => set({ navigating: true }),
  stop: () => set({ navigating: false }),
  setUnsaved: (unsaved) => set({ unsaved }),
}));

/** Call right before `router.push`/`router.replace` so the page loader shows during the change. */
export const startNavigation = () => useNavigationStore.getState().start();
