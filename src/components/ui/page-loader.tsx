import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/** The one loader used across JobAI: page and data loading, and every page change. */
export function PageLoader({ overlay = false, label = "Loading…" }: { overlay?: boolean; label?: string }) {
  return (
    <div className={cn("page-loader", overlay && "overlay")} role="status" aria-live="polite">
      <span className="page-loader-mark" aria-hidden="true">
        <span className="logo-mark">
          <Sparkles className="ic" />
        </span>
      </span>
      <span>{label}</span>
    </div>
  );
}
