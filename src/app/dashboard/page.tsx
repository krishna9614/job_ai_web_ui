import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileDashboard } from "@/components/dashboard/profile-dashboard";
import { PageLoader } from "@/components/ui/page-loader";

export const metadata: Metadata = { title: "My profile" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ProfileDashboard />
    </Suspense>
  );
}
