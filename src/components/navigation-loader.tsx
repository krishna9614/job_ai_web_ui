"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { PageLoader } from "@/components/ui/page-loader";
import { useNavigationStore } from "@/stores/navigation-store";

/** Gives up if a page change never lands (e.g. it was cancelled), so the page isn't blocked. */
const MAX_WAIT_MS = 15_000;

function isPageChange(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return false;
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return false;
  // The link's own handler navigates (and calls startNavigation) only once it's ready, e.g. after saving.
  if (link.hasAttribute("data-manual-navigation")) return false;
  if (link.target && link.target !== "_self") return false;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return false;
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

/** Shows the page loader over the site while moving to another page. */
export function NavigationLoader() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const { navigating, start, stop } = useNavigationStore();

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (isPageChange(event)) start();
    };
    // Capture phase: next/link calls preventDefault() on its own clicks before a bubbling listener would see them.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [start]);

  useEffect(() => stop(), [pathname, search, stop]);

  useEffect(() => {
    if (!navigating) return;
    const timer = window.setTimeout(stop, MAX_WAIT_MS);
    window.addEventListener("popstate", stop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", stop);
    };
  }, [navigating, stop]);

  return navigating ? <PageLoader overlay /> : null;
}
