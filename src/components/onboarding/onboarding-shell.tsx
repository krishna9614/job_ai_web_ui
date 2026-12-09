import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { Leaves } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { EDIT_SECTIONS, ONBOARDING_STEPS, guidedEditHref, stepHref, strengthLabel } from "./steps";
import { useEditMode } from "./use-step-nav";

export function StrengthRing({ value, size = "sm" }: { value: number; size?: "sm" | "lg" }) {
  return (
    <div className={`ring ring-${size}`} style={{ "--p": `${value}%` } as CSSProperties}>
      <span>
        {value}%{size === "lg" ? <small>Profile strength</small> : null}
      </span>
    </div>
  );
}

export function OnboardingTop({ right }: { right: ReactNode }) {
  return (
    <div className="auth-top">
      <Logo />
      <span className="help">{right}</span>
    </div>
  );
}

/** Frames 07–12: top bar, 6-step stepper, heading with profile strength, footer navigation. */
export function OnboardingShell({
  stepIndex,
  title,
  description,
  children,
  footer,
  onSaveExit,
  onLeave,
  loading,
  dirty = false,
}: {
  stepIndex: number;
  title: ReactNode;
  description: string;
  children: ReactNode;
  footer: ReactNode;
  /** Saves the step and records it as the resume point before leaving for the dashboard. */
  onSaveExit?: () => void;
  /** Saves the step before following a stepper link to an earlier step. */
  onLeave?: (href: string) => void;
  /** Disables the form until saved data has loaded, so early edits can't drop it. */
  loading?: boolean;
  /** The form has edits that aren't saved yet; leaving through a link asks first. */
  dirty?: boolean;
}) {
  const strength = ONBOARDING_STEPS[stepIndex].strength;
  const { mode, section } = useEditMode();
  const stepLink = (i: number) => (mode === "guided" ? guidedEditHref(i) : stepHref(i));
  useUnsavedChanges(dirty);
  return (
    <main className="auth ob">
      <Leaves variant="onboarding" />
      <OnboardingTop
        right={
          mode === "section" ? (
            <Link href="/dashboard">Back to My Profile</Link>
          ) : (
          <>
            Step {stepIndex + 1} of {ONBOARDING_STEPS.length}
            <span className="sep"></span>
            {onSaveExit ? (
              <button type="button" className="link-btn" onClick={onSaveExit}>
                Save &amp; exit
              </button>
            ) : (
              <Link href="/dashboard">Save &amp; exit</Link>
            )}
          </>
          )
        }
      />
      <div className="ob-body">
        <div className="ob-card">
          {mode === "section" ? null : (
          <nav className="ob-stepper" aria-label="Profile setup progress">
            {ONBOARDING_STEPS.map((step, i) => {
              const state = i < stepIndex ? "done" : i === stepIndex ? "current" : "";
              const Icon = i < stepIndex ? Check : step.icon;
              const node = (
                <>
                  <span className="node">
                    <Icon className="ic" />
                  </span>
                  {step.label}
                </>
              );
              return (
                <Fragment key={step.slug}>
                  {i > 0 ? <span className={`ob-line ${i <= stepIndex ? "done" : ""}`}></span> : null}
                  {i < stepIndex ? (
                    <Link
                      className={`ob-step ${state}`}
                      href={stepLink(i)}
                      data-manual-navigation={onLeave ? "" : undefined}
                      onClick={
                        onLeave
                          ? (e) => {
                              e.preventDefault();
                              onLeave(stepLink(i));
                            }
                          : undefined
                      }
                    >
                      {node}
                    </Link>
                  ) : (
                    <div className={`ob-step ${state}`} aria-current={i === stepIndex ? "step" : undefined}>
                      {node}
                    </div>
                  )}
                </Fragment>
              );
            })}
          </nav>
          )}
          <div className="ob-head">
            <div>
              <h2>
                {mode === "section" ? (
                  <>
                    Edit <span className="hl">{(section ? EDIT_SECTIONS[section] : ONBOARDING_STEPS[stepIndex]).label.toLowerCase()}</span>
                  </>
                ) : (
                  title
                )}
              </h2>
              <p>{description}</p>
            </div>
            <div className="ob-strength">
              <StrengthRing value={strength} />
              <div>
                <b>Profile strength</b>
                <small>{strengthLabel(strength)}</small>
              </div>
            </div>
          </div>
          <fieldset className="ob-fields" disabled={loading} aria-busy={loading}>
            {children}
          </fieldset>
          {footer}
        </div>
      </div>
    </main>
  );
}

export function OnboardingFooter({
  stepIndex,
  onContinue,
  continueLabel = "Continue",
  loading,
  skip,
  onSkip,
  onBack,
  error,
}: {
  stepIndex: number;
  /** Back handler that saves first; falls back to a plain link to the previous step. */
  onBack?: () => void;
  onContinue?: () => void;
  continueLabel?: string;
  loading?: boolean;
  skip?: boolean;
  /** Skip handler (records progress); falls back to a plain link to the next step. */
  onSkip?: () => void;
  error?: string | null;
}) {
  // Editing from My Profile: no Skip; Cancel leaves without saving.
  const { mode } = useEditMode();
  const last = stepIndex === ONBOARDING_STEPS.length - 1;
  const label =
    mode === "section" ? "Save" : mode === "guided" ? (last ? "Save & Finish" : "Save & Continue") : continueLabel;
  const back =
    stepIndex > 0 && onBack ? (
      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack} disabled={loading}>
        <ArrowLeft className="ic ic-sm" />
        Back
      </button>
    ) : stepIndex > 0 ? (
      <Link className="btn btn-ghost btn-sm" href={mode === "guided" ? guidedEditHref(stepIndex - 1) : stepHref(stepIndex - 1)}>
        <ArrowLeft className="ic ic-sm" />
        Back
      </Link>
    ) : null;
  const cancel = (
    <Link className="btn btn-ghost btn-sm" href="/dashboard">
      Cancel
    </Link>
  );
  return (
    <>
      {error ? (
        <div className="field-err" role="alert" style={{ justifyContent: "flex-end", marginTop: 16 }}>
          {error}
        </div>
      ) : null}
      <div className="ob-foot">
        {mode === "section" ? (
          cancel
        ) : mode === "guided" ? (
          <div className="ob-foot-l">
            {cancel}
            {back}
          </div>
        ) : (
          (back ?? <span></span>)
        )}
        <div className="ob-foot-r">
          {mode || !skip ? null : onSkip ? (
            <button type="button" className="skip link-btn" onClick={onSkip} disabled={loading}>
              Skip for now
            </button>
          ) : (
            <Link className="skip" href={stepHref(stepIndex + 1)}>
              Skip for now
            </Link>
          )}
          <Button type={onContinue ? "button" : "submit"} size="sm" arrow={mode !== "section"} loading={loading} onClick={onContinue}>
            {label}
          </Button>
        </div>
      </div>
    </>
  );
}
