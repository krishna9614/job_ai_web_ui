import { Suspense, type ReactNode } from "react";

/** Steps read `?from=profile` (edit from My Profile) with useSearchParams, which needs a Suspense boundary. */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <Suspense>{children}</Suspense>;
}
