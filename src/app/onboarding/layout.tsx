import { Suspense, type ReactNode } from "react";
import { PageLoader } from "@/components/ui/page-loader";

/** Steps read `?from=profile` (edit from My Profile) with useSearchParams, which needs a Suspense boundary. */
export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}
