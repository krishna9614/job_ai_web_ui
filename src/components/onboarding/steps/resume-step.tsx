"use client";

import { Check, CircleCheck, CloudUpload, Download, FileText, Globe, Link as LinkIcon, Sparkles, Trash2 } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { TextField } from "@/components/forms/field";
import { LinkedinIcon } from "@/components/icons/brand";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useDeleteResume, useDownloadResume, useResume, useUploadResume } from "@/hooks/use-media";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatSize } from "@/lib/profile/format";
import { linkSchema, profileFormSchema } from "@/lib/profile/schema";
import { OnboardingFooter, OnboardingShell } from "../onboarding-shell";
import { useStepNav } from "../use-step-nav";

const MAX_BYTES = 5 * 1024 * 1024;

function isPdf(file: File) {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function messageOf(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

function withScheme(v: string) {
  const t = v.trim();
  return t && !/^https?:\/\//i.test(t) ? `https://${t}` : t;
}

/**
 * Step 5 — the resume uploads as soon as it is picked (replacing the current one, which the
 * backend keeps as history); portfolio, LinkedIn and GitHub links are saved to the profile.
 */
export function ResumeStep() {
  const nav = useStepNav(4);
  const profile = useProfile();
  const update = useUpdateProfile();
  const { resume } = useResume();
  const uploadResume = useUploadResume();
  const deleteResume = useDeleteResume();
  const download = useDownloadResume();
  const [uploading, setUploading] = useState<{ name: string; size: number; progress: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [linkedinInput, setLinkedin] = useState<string | null>(null);
  const [githubInput, setGithub] = useState<string | null>(null);
  const linkedin = linkedinInput ?? profile.data?.linkedin_url ?? "";
  const github = githubInput ?? profile.data?.github_url ?? "";
  const [portfolioInput, setPortfolio] = useState<string | null>(null);
  const portfolio = portfolioInput ?? profile.data?.portfolio_url ?? "";
  const [fileError, setFileError] = useState<string | null>(null);
  const [linkErrors, setLinkErrors] = useState<{ portfolio?: string; linkedin?: string; github?: string }>({});
  const [drag, setDrag] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (uploading) return;
    if (!isPdf(file)) return setFileError("Upload your resume as a PDF");
    if (file.size > MAX_BYTES) return setFileError("Files must be 5 MB or smaller");
    setFileError(null);
    setConfirmDelete(false);
    setUploading({ name: file.name, size: file.size, progress: 0 });
    uploadResume.mutate(
      {
        file,
        replaceId: resume?.id ?? null,
        onProgress: (progress) => setUploading((u) => (u ? { ...u, progress } : u)),
      },
      {
        onError: (error) => setFileError(messageOf(error, "We couldn't upload your resume. Please try again.")),
        onSettled: () => setUploading(null),
      },
    );
  };

  const removeResume = () => {
    if (!resume) return;
    setFileError(null);
    deleteResume.mutate(resume.id, {
      onSuccess: () => setConfirmDelete(false),
      onError: (error) => setFileError(messageOf(error, "We couldn't delete your resume. Please try again.")),
    });
  };

  const downloadResume = () => {
    if (!resume) return;
    setFileError(null);
    download.mutate(resume.id, {
      onError: (error) => setFileError(messageOf(error, "We couldn't download your resume. Please try again.")),
    });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    pickFile(e.dataTransfer.files[0]);
  };

  const persist = async (): Promise<boolean> => {
    if (uploading) {
      setFileError("Wait for your resume to finish uploading");
      return false;
    }
    const pf = withScheme(portfolio);
    const li = withScheme(linkedin);
    const gh = withScheme(github);
    const errs = {
      portfolio: linkSchema.safeParse(pf).error?.issues[0]?.message,
      linkedin: profileFormSchema.shape.linkedin_url.safeParse(li).error?.issues[0]?.message,
      github: profileFormSchema.shape.github_url.safeParse(gh).error?.issues[0]?.message,
    };
    setLinkErrors(errs);
    if (errs.portfolio || errs.linkedin || errs.github) return false;
    const current = profile.data;
    if (!current) return true;
    const patch: Record<string, string | null> = {};
    if (portfolioInput !== null && (pf || null) !== current.portfolio_url) patch.portfolio_url = pf || null;
    if (linkedinInput !== null && (li || null) !== current.linkedin_url) patch.linkedin_url = li || null;
    if (githubInput !== null && (gh || null) !== current.github_url) patch.github_url = gh || null;
    if (!Object.keys(patch).length) return true;
    try {
      await update.mutateAsync(patch);
      setPortfolio(null);
      setLinkedin(null);
      setGithub(null);
      return true;
    } catch {
      return false;
    }
  };

  const apiError = update.error instanceof ApiError ? update.error : null;

  return (
    <OnboardingShell
      stepIndex={4}
      title={
        <>
          Resume &amp; <span className="hl">portfolio</span>
        </>
      }
      description="Upload your resume and share your work. We'll fill in anything we find."
      onSaveExit={() => void nav.exit(persist)}
      onLeave={(href) => void nav.go(persist, href)}
      dirty={linkedinInput !== null || githubInput !== null || portfolioInput !== null}
      footer={<OnboardingFooter stepIndex={4} onBack={() => void nav.back(persist)} skip onSkip={nav.skip} onContinue={() => void nav.next(persist)} loading={nav.busy} />}
    >
      {apiError ? <Notice tone="err">{apiError.message}</Notice> : null}
      {!profile.isPending && !profile.data ? (
        <Notice tone="info">Complete Basic Info first so we can save your links to your profile.</Notice>
      ) : null}
      <div className="grid-2 g-top">
        <div>
          <div className="ob-label">Resume</div>
          <div
            className={`drop ${drag ? "drag" : ""}`}
            onDragOver={(e) => (e.preventDefault(), setDrag(true))}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
          >
            <span className="drop-ic">
              <CloudUpload className="ic ic-lg" />
            </span>
            <b>Drag &amp; drop your resume here</b>
            <small>
              or{" "}
              <button type="button" className="link-btn" style={{ color: "var(--primary)", fontWeight: 700 }} onClick={() => fileRef.current?.click()}>
                browse files
              </button>{" "}
              · PDF up to 5 MB{resume ? " · replaces your current resume" : ""}
            </small>
            <input
              ref={fileRef}
              className="file-input"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => (pickFile(e.target.files?.[0]), (e.target.value = ""))}
            />
          </div>
          {fileError ? (
            <div className="field-err" role="alert">
              {fileError}
            </div>
          ) : null}
          {uploading ? (
            <div className="file-row" aria-live="polite">
              <span className="file-ic">
                <FileText className="ic ic-sm" />
              </span>
              <div className="file-main">
                <b>{uploading.name}</b>
                <small>{formatSize(uploading.size)} · Uploading…</small>
                <div
                  className="progress"
                  role="progressbar"
                  aria-label="Upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={uploading.progress}
                >
                  <i style={{ width: `${uploading.progress}%` }}></i>
                </div>
              </div>
              <span className="pill pill-amber">{uploading.progress}%</span>
            </div>
          ) : resume ? (
            <>
              <div className="file-row">
                <span className="file-ic">
                  <FileText className="ic ic-sm" />
                </span>
                <div className="file-main">
                  <b>{resume.file_name}</b>
                  <small>
                    {formatSize(resume.file_size_bytes)} · Uploaded {formatDate(resume.uploaded_at)}
                    {resume.resume_version > 1 ? ` · Version ${resume.resume_version}` : ""}
                  </small>
                  <div className="progress">
                    <i style={{ width: "100%" }}></i>
                  </div>
                </div>
                <span className="pill">
                  <Check className="ic" /> Saved
                </span>
                <button
                  type="button"
                  className="exp-act"
                  aria-label="Download resume"
                  disabled={download.isPending}
                  onClick={downloadResume}
                >
                  <Download className="ic ic-sm" />
                </button>
                <button type="button" className="exp-act" aria-label="Delete resume" onClick={() => setConfirmDelete(true)}>
                  <Trash2 className="ic ic-sm" />
                </button>
              </div>
              {confirmDelete ? (
                <div className="file-confirm" role="alert">
                  <span>Delete this resume permanently? This can&apos;t be undone.</span>
                  <Button variant="outline" size="xs" loading={deleteResume.isPending} onClick={removeResume}>
                    Delete
                  </Button>
                  <button type="button" className="link-muted link-btn" onClick={() => setConfirmDelete(false)}>
                    Cancel
                  </button>
                </div>
              ) : null}
            </>
          ) : null}
          <div className="divider" style={{ margin: "16px 0" }}>
            or
          </div>
          <button type="button" className="btn btn-ghost btn-block btn-sm" disabled title="Coming soon">
            <Sparkles className="ic ic-sm" />
            Build a resume with AI
          </button>
        </div>
        <div>
          <div className="ob-label">
            Portfolio &amp; links
          </div>
          <TextField
            id="res-portfolio"
            label="Portfolio website"
            icon={Globe}
            placeholder="yourname.design"
            value={portfolio}
            onChange={(e) => setPortfolio(e.target.value)}
            error={linkErrors.portfolio ?? apiError?.fieldErrors.portfolio_url}
            state={portfolio && !linkErrors.portfolio ? "ok" : ""}
            trailing={portfolio && !linkErrors.portfolio ? <CircleCheck className="ic ic-sm state" /> : null}
          />
          <TextField
            id="res-linkedin"
            label="LinkedIn"
            icon={LinkedinIcon}
            placeholder="linkedin.com/in/your-name"
            value={linkedin}
            onChange={(e) => setLinkedin(e.target.value)}
            error={linkErrors.linkedin ?? apiError?.fieldErrors.linkedin_url}
          />
          <TextField
            id="res-github"
            label="GitHub / Dribbble"
            icon={LinkIcon}
            placeholder="github.com/your-name"
            value={github}
            onChange={(e) => setGithub(e.target.value)}
            error={linkErrors.github ?? apiError?.fieldErrors.github_url}
          />
        </div>
      </div>
    </OnboardingShell>
  );
}
