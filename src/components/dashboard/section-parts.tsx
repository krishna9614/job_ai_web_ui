import { ArrowRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Shown for a single field the user hasn't filled in. */
export const EMPTY_VALUE = "—";

export interface EmptyState {
  title: string;
  description: string;
  action: string;
}

export function Info({ label, value, full }: { label: string; value: ReactNode; full?: boolean }) {
  const empty = value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);
  return (
    <div className="info" style={full ? { gridColumn: "1 / -1" } : undefined}>
      <dt>{label}</dt>
      <dd className={empty ? "empty" : undefined}>{empty ? EMPTY_VALUE : value}</dd>
    </div>
  );
}

/** Replaces a section's body when none of its details are filled in. */
export function SectionEmpty({
  icon: Icon,
  href,
  title,
  description,
  action,
}: EmptyState & { icon: LucideIcon; href: string }) {
  return (
    <div className="sec-empty">
      <span className="sec-empty-ic" aria-hidden="true">
        <Icon className="ic" />
      </span>
      <h4>{title}</h4>
      <p>{description}</p>
      <Link className="btn btn-outline btn-sm" href={href}>
        {action}
        <ArrowRight className="ic ic-sm" />
      </Link>
    </div>
  );
}
