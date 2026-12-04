"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { mediaService, type UploadProgress } from "@/services/media.service";
import type { Profile } from "@/types/api";
import { queryKeys } from "./query-keys";

/** Signed photo links last 5 minutes; refresh them a minute early. */
const PHOTO_URL_STALE = 240_000;

export function useProfilePhotoUrl(profile: Profile | null | undefined) {
  const query = useQuery({
    queryKey: queryKeys.profilePhoto,
    queryFn: mediaService.getPhotoUrl,
    enabled: Boolean(profile?.has_profile_photo),
    staleTime: PHOTO_URL_STALE,
    refetchInterval: PHOTO_URL_STALE,
  });
  return profile?.has_profile_photo ? (query.data?.url ?? null) : null;
}

export function useUploadPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, onProgress }: { file: File; onProgress?: UploadProgress }) =>
      mediaService.uploadPhoto(file, onProgress),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.profile, profile);
      void queryClient.invalidateQueries({ queryKey: queryKeys.profilePhoto });
    },
  });
}

export function useDeletePhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: mediaService.deletePhoto,
    onSuccess: () => {
      queryClient.setQueryData<Profile | null>(queryKeys.profile, (p) => (p ? { ...p, has_profile_photo: false } : p));
      queryClient.removeQueries({ queryKey: queryKeys.profilePhoto });
    },
  });
}

/** The active resume, or null. */
export function useResume() {
  const query = useQuery({ queryKey: queryKeys.resumes, queryFn: mediaService.listResumes, staleTime: 30_000 });
  return { ...query, resume: query.data?.[0] ?? null };
}

export function useUploadResume() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, replaceId, onProgress }: { file: File; replaceId: string | null; onProgress?: UploadProgress }) =>
      mediaService.uploadResume(file, replaceId, onProgress),
    onSuccess: (resume) => queryClient.setQueryData(queryKeys.resumes, [resume]),
  });
}

export function useDeleteResume() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: mediaService.deleteResume,
    onSuccess: () => queryClient.setQueryData(queryKeys.resumes, []),
  });
}

/** Fetches a fresh 60-second link and starts the download (the link sends the original file name). */
export function useDownloadResume() {
  return useMutation({
    mutationFn: mediaService.getResumeDownloadUrl,
    onSuccess: ({ url }) => window.location.assign(url),
  });
}
