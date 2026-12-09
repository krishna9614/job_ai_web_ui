"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useUpdateOnboarding } from "@/hooks/use-profile-setup";
import { startNavigation } from "@/stores/navigation-store";
import { EDIT_SECTIONS, ONBOARDING_STEPS, guidedEditHref, stepHref, type EditSectionId } from "./steps";

/**
 * How a step was opened from My Profile:
 * - `guided` (`?edit=guided`, the Edit profile button): Save & Continue through every step, then back to My Profile.
 * - `section` (`?from=profile&section=…`, a section's Edit): only that section's fields; Save returns to My Profile.
 * - `null`: first-time setup.
 */
export function useEditMode(): { mode: "guided" | "section" | null; section: EditSectionId | null } {
  const params = useSearchParams();
  if (params.get("edit") === "guided") return { mode: "guided", section: null };
  if (params.get("from") !== "profile") return { mode: null, section: null };
  const section = params.get("section");
  return { mode: "section", section: section && section in EDIT_SECTIONS ? (section as EditSectionId) : null };
}

/** Whether a part of a step's form belongs to the section being edited (always true outside section editing). */
export function useShowsSection(): (id: EditSectionId) => boolean {
  const { section } = useEditMode();
  return (id) => !section || section === id;
}

/**
 * Persists the current step, records progress (so "Save & exit" resumes there), then navigates.
 * `busy` stays true after a successful save until the next page replaces this one, so the
 * button keeps its loader and can't be pressed twice.
 */
export function useStepNav(stepIndex: number) {
  const router = useRouter();
  const { mode } = useEditMode();
  const onboarding = useUpdateOnboarding();
  const [busy, setBusy] = useState(false);
  /** Guards against a second save starting before React re-renders the disabled button (e.g. Enter twice). */
  const running = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const last = stepIndex === ONBOARDING_STEPS.length - 1;
  const hrefFor = (index: number) => (mode === "guided" ? guidedEditHref(index) : stepHref(index));
  // Cache Components keeps a left page's state for Back/forward; clear the loader when it's hidden.
  useEffect(
    () => () => {
      running.current = false;
      setBusy(false);
    },
    [],
  );
  const begin = () => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    return true;
  };
  const fail = () => {
    running.current = false;
    setBusy(false);
  };
  const navigate = (href: string) => {
    startNavigation();
    router.push(href);
  };

  const run = async (persist: (() => Promise<boolean>) | null, target: "next" | "exit") => {
    if (!begin()) return;
    setError(null);
    try {
      if (persist && !(await persist())) return fail();
      // Editing an existing profile: navigate only, onboarding progress is left as it is.
      if (mode === "section") return navigate("/dashboard?saved=1");
      if (mode === "guided")
        return navigate(target === "exit" || last ? "/dashboard?saved=1" : hrefFor(stepIndex + 1));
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
      fail();
    }
  };

  /** Saves edits before going back to an earlier step; progress isn't changed. */
  const go = async (persist: () => Promise<boolean>, href: string) => {
    if (!begin()) return;
    if (await persist()) navigate(href);
    else fail();
  };

  return {
    busy,
    error,
    mode,
    go,
    back: (persist: () => Promise<boolean>) => go(persist, hrefFor(stepIndex - 1)),
    next: (persist: () => Promise<boolean>) => run(persist, "next"),
    skip: () => run(null, "next"),
    exit: (persist: () => Promise<boolean>) => run(persist, "exit"),
  };
}
