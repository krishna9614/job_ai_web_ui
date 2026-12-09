"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useUpdateOnboarding } from "@/hooks/use-profile-setup";
import { startNavigation } from "@/stores/navigation-store";
import { ONBOARDING_STEPS, stepHref } from "./steps";

/** True when the step was opened from My Profile's Edit button (`?from=profile`). */
export function useEditingFromProfile(): boolean {
  return useSearchParams().get("from") === "profile";
}

/**
 * Persists the current step, records progress (so "Save & exit" resumes there), then navigates.
 * `busy` stays true after a successful save until the next page replaces this one, so the
 * button keeps its loader and can't be pressed twice.
 */
export function useStepNav(stepIndex: number) {
  const router = useRouter();
  const editing = useEditingFromProfile();
  const onboarding = useUpdateOnboarding();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const last = stepIndex === ONBOARDING_STEPS.length - 1;
  // Cache Components keeps a left page's state for Back/forward; clear the loader when it's hidden.
  useEffect(() => () => setBusy(false), []);
  const navigate = (href: string) => {
    startNavigation();
    router.push(href);
  };

  const run = async (persist: (() => Promise<boolean>) | null, target: "next" | "exit") => {
    setBusy(true);
    setError(null);
    try {
      if (persist && !(await persist())) return setBusy(false);
      if (editing) return navigate("/dashboard?saved=1");
      const step = target === "exit" ? stepIndex : stepIndex + 1;
      const progress =
        target === "next" && last
          ? { onboarding_step: ONBOARDING_STEPS.length, onboarding_status: "completed" as const }
          : { onboarding_step: step };
      if (target === "next" && last) {
        // Finishing must be recorded; otherwise setup would look incomplete next time.
        await onboarding.mutateAsync(progress);
      } else {
        // Progress tracking is best-effort: a failure here must not trap the user on the step.
        await onboarding.mutateAsync(progress).catch(() => undefined);
      }
      navigate(target === "exit" ? "/dashboard" : stepHref(step));
    } catch {
      setError("We couldn't finish your setup. Your answers are saved; please try again.");
      setBusy(false);
    }
  };

  /** Saves edits before going back to an earlier step; progress isn't changed. */
  const go = async (persist: () => Promise<boolean>, href: string) => {
    setBusy(true);
    if (await persist()) navigate(href);
    else setBusy(false);
  };

  return {
    busy,
    error,
    editing,
    go,
    back: (persist: () => Promise<boolean>) => go(persist, stepHref(stepIndex - 1)),
    next: (persist: () => Promise<boolean>) => run(persist, "next"),
    skip: () => run(null, "next"),
    exit: (persist: () => Promise<boolean>) => run(persist, "exit"),
  };
}
