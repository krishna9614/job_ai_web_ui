"use client";

import { Briefcase, Building, Calendar, CircleCheck, Pencil, Plus, Sparkles, Trash } from "lucide-react";
import { useState } from "react";
import { FieldShell, InputBox, SelectField, TextField } from "@/components/forms/field";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { usePreferences, useReplaceList, useSetupList } from "@/hooks/use-profile-setup";
import { ApiError } from "@/lib/api/errors";
import {
  CURRENCIES,
  EMPLOYMENT_TYPE_LABELS,
  codeFor,
  formatSalary,
  fromMonth,
  monthLabel,
  parseSalaryRange,
  sanitizeSalaryInput,
  toMonth,
} from "@/lib/profile/setup-options";
import type { Experience, ListInput } from "@/types/api";
import { OnboardingFooter, OnboardingShell } from "../onboarding-shell";
import { useStepNav } from "../use-step-nav";

const TYPES = Object.values(EMPLOYMENT_TYPE_LABELS);

interface Role {
  key: string;
  id?: string;
  company: string;
  title: string;
  employmentType: string;
  start: string;
  end: string;
  current: boolean;
  responsibilities: string;
  salary: string;
  currency: string;
  /** The saved row, so fields this form doesn't edit (or shows at month precision) survive a save. */
  saved?: Experience;
}

let nextKey = 0;
const blank = (): Role => ({
  key: `new-${++nextKey}`,
  company: "",
  title: "",
  employmentType: "Full-time",
  start: "",
  end: "",
  current: false,
  responsibilities: "",
  salary: "",
  currency: "INR",
});

function fromApi(e: Experience): Role {
  return {
    key: e.id,
    id: e.id,
    company: e.company_name ?? "",
    title: e.job_title,
    employmentType: e.employment_type ? EMPLOYMENT_TYPE_LABELS[e.employment_type] : "",
    start: toMonth(e.start_date),
    end: toMonth(e.end_date),
    current: e.is_current,
    responsibilities: e.description ?? "",
    salary: e.annual_salary === null ? "" : formatSalary(e.annual_salary, e.salary_currency),
    currency: e.salary_currency ?? "INR",
    saved: e,
  };
}

/** One amount (no range); null when empty, undefined when it isn't a valid amount. */
function parseAmount(input: string): number | null | undefined {
  const parsed = parseSalaryRange(input);
  return parsed && parsed.max === null ? parsed.min : undefined;
}

const keepDate = (saved: string | null | undefined, month: string) =>
  saved && toMonth(saved) === month ? saved : fromMonth(month);

function toApi(r: Role): ListInput<Experience> {
  const start = keepDate(r.saved?.start_date, r.start) ?? "";
  const end = r.current ? null : keepDate(r.saved?.end_date, r.end);
  return {
    id: r.id,
    company_name: r.company.trim() || null,
    job_title: r.title.trim(),
    employment_type: codeFor(EMPLOYMENT_TYPE_LABELS, r.employmentType),
    work_arrangement: r.saved?.work_arrangement ?? null,
    location_city: r.saved?.location_city ?? null,
    location_state: r.saved?.location_state ?? null,
    location_country: r.saved?.location_country ?? null,
    start_date: start,
    // A kept exact start (May 25) can fall after a new same-month end (May 1).
    end_date: end && end < start ? start : end,
    is_current: r.current,
    description: r.responsibilities.trim() || null,
    annual_salary: parseAmount(r.salary) ?? null,
    salary_currency: parseAmount(r.salary) == null ? null : r.currency,
  };
}

/** Employed users must give the title, employment type and start date; everything else is optional. */
function problems(r: Role, employed: boolean): Partial<Record<"company" | "title" | "type" | "start" | "end" | "salary", string>> {
  return {
    company: employed || r.company.trim() ? undefined : "Required",
    title: r.title.trim() ? undefined : "Required",
    type: !employed || r.employmentType ? undefined : "Required",
    start: r.start ? undefined : "Required",
    end: !r.current && r.end && r.start && r.end < r.start ? "Must be after the start date" : undefined,
    salary: parseAmount(r.salary) === undefined ? "Enter one amount, e.g. 18,00,000" : undefined,
  };
}

/**
 * Step 3 — saved to user_experience. Experience level and employment status come from the
 * Preferences step; Freshers may skip this step.
 */
export function ExperienceStep() {
  const nav = useStepNav(2);
  const prefs = usePreferences();
  const saved = useSetupList("experience");
  const replace = useReplaceList("experience");
  const [edited, setEdited] = useState<Role[] | null>(null);
  const roles = edited ?? (saved.data ?? []).map(fromApi);
  const [editing, setEditing] = useState<Role>(blank);
  const [showErrors, setShowErrors] = useState(false);
  const fresher = prefs.data?.employment_status === "fresher";
  const employed = prefs.data?.employment_status === "employed";

  const set = (patch: Partial<Role>) => setEditing((e) => ({ ...e, ...patch }));
  const hasInput = Boolean(editing.company || editing.title || editing.start || editing.salary.trim());
  const errors = showErrors ? problems(editing, employed) : {};
  const isEdit = roles.some((r) => r.key === editing.key);

  /** Adds or updates the role in the form; returns the new list, or null when it's invalid. */
  const commit = (): Role[] | null => {
    if (Object.values(problems(editing, employed)).some(Boolean)) {
      setShowErrors(true);
      return null;
    }
    const next = isEdit ? roles.map((r) => (r.key === editing.key ? editing : r)) : [...roles, editing];
    setEdited(next);
    setEditing(blank());
    setShowErrors(false);
    return next;
  };

  const persist = async (): Promise<boolean> => {
    let list = edited;
    if (hasInput) {
      list = commit();
      if (!list) return false;
    }
    if (!list) return true;
    try {
      await replace.mutateAsync(list.map(toApi));
      setEdited(null);
      return true;
    } catch {
      return false;
    }
  };

  const apiError = (replace.error ?? saved.error) instanceof ApiError ? ((replace.error ?? saved.error) as ApiError) : null;

  return (
    <OnboardingShell
      stepIndex={2}
      title={
        <>
          Your work <span className="hl">experience</span>
        </>
      }
      description="Add your roles. JobAI uses them to tailor every resume you send."
      onSaveExit={() => void nav.exit(persist)}
      onLeave={(href) => void nav.go(persist, href)}
      dirty={edited !== null || hasInput || Boolean(editing.end || editing.responsibilities || editing.salary)}
      loading={saved.isPending || prefs.isPending}
      footer={
        <OnboardingFooter
          stepIndex={2}
          onBack={() => void nav.back(persist)}
          skip={fresher}
          onSkip={nav.skip}
          onContinue={() => void nav.next(persist)}
          loading={nav.busy || saved.isPending}
        />
      }
    >
      {apiError ? <Notice tone="err">{apiError.message}</Notice> : null}
      {fresher ? (
        <div className="ai-tip">
          <span className="tip-ic">
            <Sparkles className="ic ic-sm" />
          </span>
          <span>
            You&apos;re a <b>fresher</b>, so this step is optional. Add internships or part-time roles if you have any, or skip
            for now; JobAI will highlight your skills, projects and education instead.
          </span>
        </div>
      ) : null}

      {roles.length || hasInput ? (
        <div className="level-row">
          <span className="ob-label" style={{ margin: 0 }}>
            {roles.length ? "Your roles" : null}
          </span>
          <button
            type="button"
            className="tag-add"
            style={{ marginLeft: "auto" }}
            onClick={() => (hasInput ? commit() : setEditing(blank()))}
          >
            <Plus className="ic" />
            Add another experience
          </button>
        </div>
      ) : null}

      {roles.map((exp) => (
        <div className="exp-card" key={exp.key}>
          <span className="co co-m" style={{ width: 44, height: 44, borderRadius: 12 }}>
            {(exp.company || exp.title)[0]?.toUpperCase()}
          </span>
          <div className="exp-main">
            <b>{exp.title}</b>
            <small>
              {[
                exp.company,
                exp.employmentType,
                exp.start ? `${monthLabel(exp.start)} – ${exp.current ? "Present" : monthLabel(exp.end, "—")}` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
          <button type="button" className="exp-act" aria-label={`Edit ${exp.title}`} onClick={() => (setEditing(exp), setShowErrors(false))}>
            <Pencil className="ic ic-sm" />
          </button>
          <button
            type="button"
            className="exp-act"
            aria-label={`Delete ${exp.title}`}
            onClick={() => {
              setEdited(roles.filter((r) => r.key !== exp.key));
              if (editing.key === exp.key) setEditing(blank());
            }}
          >
            <Trash className="ic ic-sm" />
          </button>
        </div>
      ))}

      <div className="ob-label" style={{ display: "flex", justifyContent: "space-between" }}>
        {isEdit ? "Edit role" : editing.current ? "Current role" : "Role"}
        <button type="button" className="cur-flag link-btn" aria-pressed={editing.current} onClick={() => set({ current: !editing.current })}>
          <CircleCheck className="ic ic-xs" />
          {editing.current ? "I currently work here" : "Mark as current role"}
        </button>
      </div>
      <div className="grid-3">
        <TextField id="exp-company" label="Company name" required={!employed} icon={Building} placeholder="Acme Inc." value={editing.company} onChange={(e) => set({ company: e.target.value })} error={errors.company} />
        <TextField id="exp-title" label="Job title" required icon={Briefcase} placeholder="Product Designer" value={editing.title} onChange={(e) => set({ title: e.target.value })} error={errors.title} />
        <SelectField
          id="exp-type"
          label="Employment type"
          required={employed}
          placeholder="Select"
          options={TYPES}
          value={editing.employmentType}
          onChange={(e) => set({ employmentType: e.target.value })}
          error={errors.type}
        />
      </div>
      <div className="grid-2">
        <TextField id="exp-start" label="Start date" required icon={Calendar} type="month" value={editing.start} onChange={(e) => set({ start: e.target.value })} error={errors.start} />
        <TextField
          id="exp-end"
          label="End date"
          icon={Calendar}
          type={editing.current ? "text" : "month"}
          state={editing.current ? "locked" : ""}
          placeholder="Present"
          readOnly={editing.current}
          value={editing.current ? "" : editing.end}
          onChange={(e) => set({ end: e.target.value })}
          error={errors.end}
        />
      </div>
      <div className="grid-2">
        <FieldShell id="exp-salary" label={editing.current ? "Current salary (CTC, per year)" : "Last drawn salary (per year)"} error={errors.salary}>
          <InputBox
            error={errors.salary}
            leading={
              <span className="cc">
                <select aria-label="Salary currency" value={editing.currency} onChange={(e) => set({ currency: e.target.value })}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </span>
            }
          >
            <input
              id="exp-salary"
              inputMode="decimal"
              placeholder="18,00,000"
              value={editing.salary}
              onChange={(e) => {
                const typed = (e.nativeEvent as InputEvent).inputType === "insertText";
                // As in Expected salary: typed letters are dropped; a pasted range or "18L" is kept so Save rejects it.
                set({ salary: typed ? sanitizeSalaryInput(e.target.value) : e.target.value });
              }}
            />
          </InputBox>
        </FieldShell>
      </div>
      <FieldShell id="exp-resp" label="Key responsibilities">
        <InputBox boxClassName="textarea">
          <textarea
            id="exp-resp"
            maxLength={5000}
            placeholder="What did you own, ship or improve?"
            value={editing.responsibilities}
            onChange={(e) => set({ responsibilities: e.target.value })}
          />
        </InputBox>
      </FieldShell>
      {isEdit ? (
        <Button type="button" variant="ghost" size="xs" onClick={commit}>
          Update role
        </Button>
      ) : null}
    </OnboardingShell>
  );
}
