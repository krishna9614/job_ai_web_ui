import type { AxiosProgressEvent } from "axios";
import { apiClient } from "@/lib/api/client";
import type { Profile, Resume, SignedUrl } from "@/types/api";

/** Uploads can be up to 5 MB, so they get longer than the default 20 s timeout. */
const UPLOAD_TIMEOUT = 120_000;

export type UploadProgress = (percent: number) => void;

function upload<T>(method: "post" | "put", url: string, file: File, onProgress?: UploadProgress) {
  const body = new FormData();
  body.append("file", file);
  return apiClient.request<T>({
    method,
    url,
    data: body,
    timeout: UPLOAD_TIMEOUT,
    // axios drops this in the browser so it can add the multipart boundary itself.
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e: AxiosProgressEvent) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
}

export const mediaService = {
  /** PUT /api/v1/users/me/profile/photo — JPEG, PNG or WebP up to 2 MB; replaces any previous photo. */
  async uploadPhoto(file: File, onProgress?: UploadProgress): Promise<Profile> {
    const { data } = await upload<Profile>("put", "/backend/users/me/profile/photo", file, onProgress);
    return data;
  },

  /** GET /api/v1/users/me/profile/photo — a private link valid for 5 minutes. */
  async getPhotoUrl(): Promise<SignedUrl> {
    const { data } = await apiClient.get<SignedUrl>("/backend/users/me/profile/photo");
    return data;
  },

  /** DELETE /api/v1/users/me/profile/photo */
  async deletePhoto(): Promise<void> {
    await apiClient.delete("/backend/users/me/profile/photo");
  },

  /** GET /api/v1/users/me/resumes — the active resume (an empty list when there is none). */
  async listResumes(): Promise<Resume[]> {
    const { data } = await apiClient.get<Resume[]>("/backend/users/me/resumes");
    return data;
  },

  /** POST /api/v1/users/me/resumes (first resume) or PUT /resumes/{id} (replace; the old version is kept as history). */
  async uploadResume(file: File, replaceId: string | null, onProgress?: UploadProgress): Promise<Resume> {
    const { data } = replaceId
      ? await upload<Resume>("put", `/backend/users/me/resumes/${encodeURIComponent(replaceId)}`, file, onProgress)
      : await upload<Resume>("post", "/backend/users/me/resumes", file, onProgress);
    return data;
  },

  /** GET /api/v1/users/me/resumes/{id}/download — a 60-second link that downloads with the original name. */
  async getResumeDownloadUrl(id: string): Promise<SignedUrl> {
    const { data } = await apiClient.get<SignedUrl>(`/backend/users/me/resumes/${encodeURIComponent(id)}/download`);
    return data;
  },

  /** DELETE /api/v1/users/me/resumes/{id} — permanently removes the resume and its file. */
  async deleteResume(id: string): Promise<void> {
    await apiClient.delete(`/backend/users/me/resumes/${encodeURIComponent(id)}`);
  },
};
