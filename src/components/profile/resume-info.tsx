"use client";

import { Download } from "lucide-react";
import { EMPTY_VALUE } from "@/components/dashboard/section-parts";
import { useDownloadResume, useResume } from "@/hooks/use-media";
import { ApiError } from "@/lib/api/errors";
import { formatDate, formatSize } from "@/lib/profile/format";

/** My Profile: the active resume with a download link. */
export function ResumeInfo() {
  const { resume, isPending } = useResume();
  const download = useDownloadResume();
  if (isPending) return <span className="muted-value">Loading…</span>;
  if (!resume) return <span className="muted-value">{EMPTY_VALUE}</span>;
  return (
    <span className="resume-info">
      <button
        type="button"
        className="link-btn"
        disabled={download.isPending}
        onClick={() => download.mutate(resume.id)}
        aria-label={`Download ${resume.file_name}`}
      >
        {resume.file_name}
        <Download className="ic ic-xs" />
      </button>
      <small>
        {formatSize(resume.file_size_bytes)} · Uploaded {formatDate(resume.uploaded_at)}
      </small>
      {download.error instanceof ApiError ? <span className="field-err">{download.error.message}</span> : null}
    </span>
  );
}
