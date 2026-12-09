"use client";

import { useEffect } from "react";
import { useNavigationStore } from "@/stores/navigation-store";

/**
 * While `dirty`, leaving through a link asks for confirmation (see NavigationLoader) and
 * reloading or closing the tab shows the browser's own warning.
 */
export function useUnsavedChanges(dirty: boolean) {
  const setUnsaved = useNavigationStore((s) => s.setUnsaved);

  useEffect(() => {
    setUnsaved(dirty);
    return () => setUnsaved(false);
  }, [dirty, setUnsaved]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
