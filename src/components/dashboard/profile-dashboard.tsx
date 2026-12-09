"use client";

import { CircleCheck, Pencil, RefreshCw, Sparkles, UserPlus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Leaves } from "@/components/layout/auth-shell";
import { guidedEditHref } from "@/components/onboarding/steps";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { PageLoader } from "@/components/ui/page-loader";
import { useCurrentUser } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api/errors";
import { ChangeEmailCard } from "./change-email-card";
import { DashboardHeader } from "./dashboard-header";
import { AccountCard, ProfileSections, ProfileSummaryCard } from "./profile-view";
import { PROFILE_SECTIONS } from "./sections";

const EMAIL_NOTICES: Record<string, { tone: "ok" | "info" | "err"; text: string }> = {
  changed: { tone: "ok", text: "Your email address has been updated." },
  pending: {
    tone: "info",
    text: "Email confirmed. Open the link we sent to your other address to finish changing your email.",
  },
  invalid: { tone: "err", text: "That email confirmation link is invalid, has expired or has already been used." },
};

/**
 * User Profile Dashboard: GET /users/me + GET /users/me/profile. Every section is edited in its
 * onboarding step (section edits and the guided Edit profile return here with `?saved=1`).
 */
export function ProfileDashboard() {
  const user = useCurrentUser();
  const profile = useProfile();
  const searchParams = useSearchParams();
  const emailNotice = EMAIL_NOTICES[searchParams.get("email") ?? ""];
  const [emailNoticeDismissed, setEmailNoticeDismissed] = useState(false);
  const [savedDismissed, setSavedDismissed] = useState(false);
  const saved = searchParams.get("saved") === "1" && !savedDismissed;

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSavedDismissed(true), 6000);
    return () => clearTimeout(t);
  }, [saved]);

  const loading = user.isPending || profile.isPending;
  const loadError = (user.error ?? profile.error) as ApiError | null;
  const hasProfile = Boolean(profile.data);

  const heading = hasProfile || loading ? "My" : "Welcome to";
  const subtitle = "View and manage the information JobAI uses to match and apply for you.";

  return (
    <main className="dash">
      <Leaves variant="onboarding" />
      <DashboardHeader user={user.data} profile={profile.data} />
      <div className="dash-main">
        <div className="container">
          <div className="dash-head">
            <div>
              <h1>
                {heading} <span className="hl">{!hasProfile && !loading ? "JobAI" : "profile"}</span>
              </h1>
              <p>{subtitle}</p>
            </div>
            {hasProfile ? (
              <div className="actions">
                <Link className="btn btn-ghost btn-sm" href={guidedEditHref(0)}>
                  <Pencil className="ic ic-sm" />
                  Edit profile
                </Link>
              </div>
            ) : null}
          </div>

          {emailNotice && !emailNoticeDismissed ? (
            <Notice tone={emailNotice.tone} onDismiss={() => setEmailNoticeDismissed(true)}>
              {emailNotice.text}
            </Notice>
          ) : null}
          {saved ? (
            <Notice tone="ok" onDismiss={() => setSavedDismissed(true)}>
              Your changes have been saved.
            </Notice>
          ) : null}

          {loading ? (
            <PageLoader label="Loading your profile…" />
          ) : loadError ? (
            <div className="card empty-card" role="alert">
              <h2>
                We couldn’t load <span className="hl">your profile</span>
              </h2>
              <p className="sub">{loadError.message}</p>
              <Button
                arrow={<RefreshCw className="ic ic-sm" />}
                loading={user.isFetching || profile.isFetching}
                onClick={() => {
                  void user.refetch();
                  void profile.refetch();
                }}
              >
                Try again
              </Button>
            </div>
          ) : user.data ? (
            <div className="dash-grid">
              <aside className="dash-side">
                <ProfileSummaryCard profile={profile.data ?? null} user={user.data} />
                <AccountCard user={user.data} />
                <ChangeEmailCard currentEmail={user.data.email} />
              </aside>
              {profile.data ? (
                <ProfileSections profile={profile.data} />
              ) : (
                <div className="card empty-card">
                  <div className="icon-tile" style={{ margin: "0 auto 18px" }}>
                    <UserPlus className="ic ic-lg" />
                  </div>
                  <h2>
                    You haven’t created <span className="hl">your profile</span> yet
                  </h2>
                  <p className="sub">
                    Add your details once and JobAI will use them to find roles, tailor resumes and fill in applications for you.
                  </p>
                  <div className="done-ctas">
                    <Link className="btn btn-primary" href="/onboarding/basic">
                      <Sparkles className="ic ic-sm" />
                      Create profile
                    </Link>
                  </div>
                  <div className="done-list">
                    {PROFILE_SECTIONS.map((s) => (
                      <span key={s.id}>
                        <CircleCheck className="ic ic-sm" />
                        {s.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
