"use client";

import type { CSSProperties, ReactNode } from "react";
import { useProfilePhotoUrl } from "@/hooks/use-media";
import { initials } from "@/lib/profile/format";
import type { Profile, User } from "@/types/api";

export function photoStyle(url: string | null | undefined): CSSProperties | undefined {
  return url ? { backgroundImage: `url("${url}")`, backgroundSize: "cover", backgroundPosition: "center" } : undefined;
}

/** The profile photo (via a short-lived private link) or the user's initials. */
export function ProfileAvatar({
  profile,
  user,
  size = "lg",
  preview,
  children,
}: {
  profile: Profile | null | undefined;
  user?: User | null;
  size?: "lg" | "sm";
  /** A local image shown instead of the saved photo (e.g. picked but not uploaded yet). */
  preview?: string | null;
  children?: ReactNode;
}) {
  const saved = useProfilePhotoUrl(profile);
  const url = preview ?? saved;
  return (
    <span className={size === "lg" ? "avatar-lg" : "avatar-sm"} style={photoStyle(url)} aria-hidden>
      {url ? null : initials(profile, user)}
      {children}
    </span>
  );
}
