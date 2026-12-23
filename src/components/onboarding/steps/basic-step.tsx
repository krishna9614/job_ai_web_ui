"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Building2, Camera, ChevronDown, CircleCheck, Clock, Lock, Mail, MapPin, Sparkles, Upload, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { CountryField } from "@/components/forms/country-field";
import { FieldShell, InputBox, SelectField, TextField } from "@/components/forms/field";
import { ProfileAvatar } from "@/components/profile/profile-avatar";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { useCurrentUser } from "@/hooks/use-auth";
import { useDeletePhoto, useUploadPhoto } from "@/hooks/use-media";
import { useCreateProfile, useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api/errors";
import { normalizePhoneInput, PHONE_COUNTRIES, phoneDigitsFor } from "@/lib/profile/countries";
import { EXPERIENCE_RANGES, experienceLabel } from "@/lib/profile/setup-options";
import {
  profileFormSchema,
  profileToForm,
  toCreatePayload,
  toUpdatePayload,
  type ProfileFormValues,
} from "@/lib/profile/schema";
import { OnboardingFooter, OnboardingShell } from "../onboarding-shell";
import { useShowsSection, useStepNav } from "../use-step-nav";

const EXPERIENCE = EXPERIENCE_RANGES.map((r) => r.label);
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PHOTO_MAX_BYTES = 2 * 1024 * 1024;

const personName = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be at most 100 characters`)
    .refine((v) => /\p{L}/u.test(v), `${label} must contain letters`);

const basicSchema = z.object({
  firstName: personName("First name"),
  lastName: personName("Last name"),
  headline: profileFormSchema.shape.professional_headline,
  dial: profileFormSchema.shape.phone_country_code,
  phone: profileFormSchema.shape.phone_number,
  city: profileFormSchema.shape.city,
  state: profileFormSchema.shape.state_province,
  country: profileFormSchema.shape.country_code,
  totalExperience: z.string(),
}).superRefine((v, ctx) => {
  const digits = phoneDigitsFor(v.dial);
  if (v.phone && !new RegExp(`^\\d{${digits}}$`).test(v.phone)) {
    ctx.addIssue({ code: "custom", path: ["phone"], message: `Enter a ${digits}-digit mobile number` });
  }
});
type BasicValues = z.infer<typeof basicSchema>;

/** Step 1 — persisted to the profile API (POST when new, PATCH when it already exists). */
export function BasicStep() {
  const nav = useStepNav(0);
  const shows = useShowsSection();
  const user = useCurrentUser();
  const profile = useProfile();
  const create = useCreateProfile();
  const update = useUpdateProfile();
  const uploadPhoto = useUploadPhoto();
  const deletePhoto = useDeletePhoto();
  /** Picked before the profile exists; uploaded right after it is created. */
  const [pendingPhoto, setPendingPhoto] = useState<{ file: File; url: string } | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<BasicValues>({
    resolver: zodResolver(basicSchema),
    defaultValues: { firstName: "", lastName: "", headline: "", dial: "+91", phone: "", city: "", state: "", country: "", totalExperience: "" },
  });

  const dial = useWatch({ control, name: "dial" });
  const savedDial = profile.data?.phone_country_code;
  const phoneField = register("phone");

  useEffect(() => {
    if (profile.isPending || isDirty) return;
    const p = profile.data;
    reset({
      // A middle name saved before first/last editing joins the first name; saving then clears middle_name.
      firstName: [p?.first_name, p?.middle_name].filter(Boolean).join(" "),
      lastName: p?.last_name ?? "",
      headline: p?.professional_headline ?? "",
      dial: p?.phone_country_code || "+91",
      phone: (p?.phone_number ?? "").replace(/\D/g, ""),
      city: p?.city ?? "",
      state: p?.state_province ?? "",
      country: p?.country_code ?? "",
      totalExperience: experienceLabel(p?.total_experience_years),
    });
  }, [profile.isPending, profile.data, isDirty, reset]);

  useEffect(() => () => void (pendingPhoto && URL.revokeObjectURL(pendingPhoto.url)), [pendingPhoto]);

  const photoFailed = (error: unknown) =>
    setPhotoError(error instanceof ApiError ? error.message : "We couldn't save your photo. Please try again.");

  const pickPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setPhotoError("Upload a JPEG, PNG or WebP image");
    if (file.size > PHOTO_MAX_BYTES) return setPhotoError("Photos must be 2 MB or smaller");
    setPhotoError(null);
    if (!profile.data) return setPendingPhoto({ file, url: URL.createObjectURL(file) });
    setPendingPhoto(null);
    uploadPhoto.mutate({ file }, { onError: photoFailed });
  };

  const removePhoto = () => {
    setPhotoError(null);
    if (pendingPhoto) setPendingPhoto(null);
    else deletePhoto.mutate(undefined, { onError: photoFailed });
  };

  const hasPhoto = Boolean(pendingPhoto || profile.data?.has_profile_photo);
  const photoBusy = uploadPhoto.isPending || deletePhoto.isPending;

  const persist = async (values: BasicValues): Promise<boolean> => {
    const current = profile.data;
    // Untouched names stay as saved (a contact-only save must not move a middle name into First name).
    const nameEdited =
      !current ||
      values.firstName !== [current.first_name, current.middle_name].filter(Boolean).join(" ") ||
      values.lastName !== (current.last_name ?? "");
    const next: ProfileFormValues = {
      ...profileToForm(current),
      ...(nameEdited ? { first_name: values.firstName, middle_name: "", last_name: values.lastName } : {}),
      professional_headline: values.headline,
      phone_country_code: values.phone ? values.dial : "",
      phone_number: values.phone,
      city: values.city,
      state_province: values.state,
      country_code: values.country,
    };
    const years = EXPERIENCE_RANGES.find((r) => r.label === values.totalExperience)?.years ?? null;
    try {
      if (current) {
        const patch = toUpdatePayload(next, current);
        if (years !== current.total_experience_years) patch.total_experience_years = years;
        if (Object.keys(patch).length) await update.mutateAsync(patch);
      } else {
        await create.mutateAsync({ ...toCreatePayload(next), total_experience_years: years });
      }
    } catch {
      return false;
    }
    if (pendingPhoto) {
      try {
        await uploadPhoto.mutateAsync({ file: pendingPhoto.file });
        setPendingPhoto(null);
      } catch (error) {
        photoFailed(error);
        return false;
      }
    }
    return true;
  };

  const validated = () =>
    new Promise<boolean>((resolve) => void handleSubmit(async (v) => resolve(await persist(v)), () => resolve(false))());

  const mutationError = (create.error ?? update.error) as ApiError | null;
  // A saved value outside the section being edited can still fail validation; say so instead of failing silently.
  const hiddenInvalid =
    (!shows("personal") && Boolean(errors.firstName || errors.lastName || errors.headline)) ||
    (!shows("contact") && Boolean(errors.phone || errors.dial || errors.city || errors.state || errors.country));
  const loadError = profile.error instanceof ApiError ? profile.error : null;

  return (
    <form onSubmit={(e) => (e.preventDefault(), void nav.next(validated))} noValidate>
      <OnboardingShell
        stepIndex={0}
        title={
          <>
            Let&apos;s set up <span className="hl">your profile</span>
          </>
        }
        description="This helps us find the best job opportunities for you."
        onSaveExit={() => void nav.exit(validated)}
        dirty={isDirty || Boolean(pendingPhoto)}
        footer={<OnboardingFooter stepIndex={0} loading={nav.busy} />}
      >
        {loadError ? <Notice tone="err">{loadError.message}</Notice> : null}
        {mutationError ? <Notice tone="err">{mutationError.message}</Notice> : null}
        {hiddenInvalid ? (
          <Notice tone="err">Some of your other saved details need fixing first. Edit Profile shows every field.</Notice>
        ) : null}
        {shows("personal") ? (
        <div className="photo-up">
          <ProfileAvatar profile={profile.data} user={user.data} preview={pendingPhoto?.url}>
            <span className="cam">
              <Camera className="ic ic-sm" />
            </span>
          </ProfileAvatar>
          <div className="photo-meta">
            <b>Profile photo</b>
            <small>Profiles with a photo get 2.3× more recruiter views</small>
            <div className="photo-btns">
              <Button variant="ghost" size="xs" loading={uploadPhoto.isPending} disabled={photoBusy} onClick={() => fileRef.current?.click()}>
                <Upload className="ic ic-sm" />
                {uploadPhoto.isPending ? "Uploading…" : hasPhoto ? "Upload new" : "Upload photo"}
              </Button>
              {hasPhoto ? (
                <button type="button" className="link-muted link-btn" disabled={photoBusy} onClick={removePhoto}>
                  {deletePhoto.isPending ? "Removing…" : "Remove"}
                </button>
              ) : null}
              <input
                ref={fileRef}
                className="file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  pickPhoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            {photoError ? (
              <div className="field-err" role="alert">
                {photoError}
              </div>
            ) : pendingPhoto ? (
              <small className="photo-hint">Saved when you continue</small>
            ) : (
              <small className="photo-hint">JPEG, PNG or WebP, up to 2 MB</small>
            )}
          </div>
          <div className="ai-tip ai-tip-side">
            <span className="tip-ic">
              <Sparkles className="ic ic-sm" />
            </span>
            <span>
              We pre-filled these details from <b>your JobAI account</b>. Just review and confirm.
            </span>
          </div>
        </div>
        ) : null}
        <div className="grid-2">
          {shows("personal") ? (
          <>
          <TextField
            id="ob-first-name"
            label="First name"
            required
            icon={User}
            autoComplete="given-name"
            placeholder="Jessica"
            error={errors.firstName?.message ?? mutationError?.fieldErrors.first_name}
            {...register("firstName")}
          />
          <TextField
            id="ob-last-name"
            label="Last name"
            required
            icon={User}
            autoComplete="family-name"
            placeholder="Morgan"
            error={errors.lastName?.message ?? mutationError?.fieldErrors.last_name}
            {...register("lastName")}
          />
          <TextField
            id="ob-headline"
            label="Professional headline"
            icon={Briefcase}
            placeholder="Senior Product Designer"
            error={errors.headline?.message ?? mutationError?.fieldErrors.professional_headline}
            {...register("headline")}
          />
          <SelectField
            id="ob-experience"
            label="Total experience"
            icon={Clock}
            options={EXPERIENCE}
            placeholder="Select"
            {...register("totalExperience")}
          />
          </>
          ) : null}
          {shows("contact") ? (
          <>
          <TextField
            id="ob-email"
            label="Email address"
            labelExtra={
              user.data?.email_verified_at ? (
                <span className="verified">
                  <CircleCheck className="ic ic-xs" />
                  Verified
                </span>
              ) : null
            }
            icon={Mail}
            state="locked"
            value={user.data?.email ?? ""}
            trailing={<Lock className="ic ic-sm state" />}
            readOnly
          />
          <FieldShell
            id="ob-phone"
            label="Phone number"
            error={errors.phone?.message ?? errors.dial?.message ?? mutationError?.fieldErrors.phone_number}
          >
            <InputBox
              error={errors.phone?.message}
              leading={
                <span className="cc cc-pick">
                  <select aria-label="Country calling code" {...register("dial")}>
                    {PHONE_COUNTRIES.map((c) => (
                      <option key={c.dial} value={c.dial} title={c.country}>
                        {c.label}
                      </option>
                    ))}
                    {savedDial && !PHONE_COUNTRIES.some((c) => c.dial === savedDial) ? (
                      <option value={savedDial}>{savedDial}</option>
                    ) : null}
                  </select>
                  <ChevronDown className="ic ic-sm" aria-hidden />
                </span>
              }
            >
              <input
                id="ob-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9876543210"
                {...phoneField}
                onChange={(e) => {
                  const next = normalizePhoneInput(e.target.value, dial);
                  const typed = (e.nativeEvent as InputEvent).inputType === "insertText";
                  // Typing stops at the limit; an overlong paste is kept whole so validation flags it.
                  e.target.value = typed && next.length > phoneDigitsFor(dial) ? next.slice(0, phoneDigitsFor(dial)) : next;
                  return phoneField.onChange(e);
                }}
              />
            </InputBox>
          </FieldShell>
          <TextField
            id="ob-city"
            label="City"
            icon={Building2}
            autoComplete="address-level2"
            placeholder="Pune"
            error={errors.city?.message ?? mutationError?.fieldErrors.city}
            {...register("city")}
          />
          <TextField
            id="ob-state"
            label="State / province"
            icon={MapPin}
            autoComplete="address-level1"
            placeholder="Maharashtra"
            error={errors.state?.message ?? mutationError?.fieldErrors.state_province}
            {...register("state")}
          />
          <CountryField
            id="ob-country"
            savedCode={profile.data?.country_code}
            error={errors.country?.message ?? mutationError?.fieldErrors.country_code}
            {...register("country")}
          />
          </>
          ) : null}
        </div>
      </OnboardingShell>
    </form>
  );
}
