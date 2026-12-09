"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageLoader } from "@/components/ui/page-loader";
import { useNavigationStore } from "@/stores/navigation-store";

/** Gives up if a page change never lands (e.g. it was cancelled), so the page isn't blocked. */
const MAX_WAIT_MS = 15_000;

/** The in-app page a click leads to, or null when the click doesn't change page here. */
function pageChangeHref(event: MouseEvent): string | null {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = (event.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement) || link.hasAttribute("download")) return null;
  // The link's own handler navigates (and calls startNavigation) only once it's ready, e.g. after saving.
  if (link.hasAttribute("data-manual-navigation")) return null;
  if (link.target && link.target !== "_self") return null;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname.startsWith("/api/")) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return url.pathname + url.search + url.hash;
}

/** Shows the page loader over the site while moving to another page, and asks before discarding unsaved edits. */
export function NavigationLoader() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const { navigating, start, stop, setUnsaved } = useNavigationStore();
  /** A page the user tried to open while the current one has unsaved changes. */
  const [leavingTo, setLeavingTo] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const href = pageChangeHref(event);
      if (!href) return;
      if (useNavigationStore.getState().unsaved) {
        // Stop next/link (and the browser) from following the link until the user decides.
        event.preventDefault();
        event.stopPropagation();
        setLeavingTo(href);
        return;
      }
      start();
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

  // showModal() makes the page behind inert, so focus and keys can't reach the form while asking.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (leavingTo && dialog && !dialog.open) dialog.showModal();
  }, [leavingTo]);

  const discard = () => {
    if (!leavingTo) return;
    setUnsaved(false);
    setLeavingTo(null);
    start();
    router.push(leavingTo);
  };

  return (
    <>
      {leavingTo ? (
        <dialog
          ref={dialogRef}
          className="card confirm-dialog"
          role="alertdialog"
          aria-labelledby="unsaved-title"
          aria-describedby="unsaved-desc"
          onCancel={(e) => (e.preventDefault(), setLeavingTo(null))}
          onClick={(e) => e.target === e.currentTarget && setLeavingTo(null)}
        >
          <div className="confirm-body">
            <h4 id="unsaved-title">Discard unsaved changes?</h4>
            <p id="unsaved-desc">You have changes on this page that aren&apos;t saved. If you leave now, they&apos;ll be lost.</p>
            <div className="confirm-actions">
              <Button variant="ghost" size="sm" autoFocus onClick={() => setLeavingTo(null)}>
                Keep editing
              </Button>
              <Button size="sm" onClick={discard}>
                Discard changes
              </Button>
            </div>
          </div>
        </dialog>
      ) : null}
      {navigating ? <PageLoader overlay /> : null}
    </>
  );
}
