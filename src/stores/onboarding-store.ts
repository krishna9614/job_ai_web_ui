import { create } from "zustand";

/**
 * Client-only onboarding state. Every step's answers are loaded from and saved to the API; this
 * only keeps the name typed at sign-up, which pre-fills Basic Info before the profile exists.
 */
export interface OnboardingDraft {
  fullNameHint: string;
}

const initialDraft: OnboardingDraft = { fullNameHint: "" };

interface OnboardingState {
  draft: OnboardingDraft;
  update: (patch: Partial<OnboardingDraft>) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()((set) => ({
  draft: initialDraft,
  update: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),
  reset: () => set({ draft: initialDraft }),
}));
