"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Briefcase, Building2, Camera, CircleCheck, Clock, Lock, Mail, MapPin, Sparkles, Upload, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CountryField } from "@/components/forms/country-field";
import { FieldShell, InputBox, SelectField, TextField } from "@/components/forms/field";
import { Notice } from "@/components/ui/notice";
import { useCurrentUser } from "@/hooks/use-auth";
import { useCreateProfile, useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { ApiError } from "@/lib/api/errors";
import { DIAL_CODES } from "@/lib/profile/countries";
import { initials } from "@/lib/profile/format";
import { splitFullName } from "@/lib/profile/location";
import { EXPERIENCE_RANGES, experienceLabel } from "@/lib/profile/setup-options";
import {
  profileFormSchema,
  profileToForm,
  toCreatePayload,
  toUpdatePayload,
  type ProfileFormValues,
} from "@/lib/profile/schema";
import { useOnboardingStore } from "@/stores/onboarding-store";
import { OnboardingFooter, OnboardingShell } from "../onboarding-shell";
import { useStepNav } from "../use-step-nav";

const EXPERIENCE = EXPERIENCE_RANGES.map((r) => r.label);

const basicSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(300, "Name is too long"),
  headline: profileFormSchema.shape.professional_headline,
  dial: profileFormSchema.shape.phone_country_code,
  phone: profileFormSchema.shape.phone_number,
  city: profileFormSchema.shape.city,
  state: profileFormSchema.shape.state_province,
  country: profileFormSchema.shape.country_code,
  totalExperience: z.string(),
});
type BasicValues = z.infer<typeof basicSchema>;

/** Step 1 — persisted to the profile API (POST when new, PATCH when it already exists). */
export function BasicStep() {
  const nav = useStepNav(0);
  const user = useCurrentUser();
  const profile = useProfile();
  const create = useCreateProfile();
  const update = useUpdateProfile();
  const { draft } = useOnboardingStore();
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<BasicValues>({
    resolver: zodResolver(basicSchema),
    defaultValues: { fullName: "", headline: "", dial: "+1", phone: "", city: "", state: "", country: "", totalExperience: "" },
  });

  useEffect(() => {
    if (profile.isPending || isDirty) return;
    const p = profile.data;
    reset({
      fullName: p ? [p.first_name, p.middle_name, p.last_name].filter(Boolean).join(" ") : draft.fullNameHint,
      headline: p?.professional_headline ?? "",
      dial: p?.phone_country_code ?? "+1",
      phone: p?.phone_number ?? "",
      city: p?.city ?? "",
      state: p?.state_province ?? "",
      country: p?.country_code ?? "",
      totalExperience: experienceLabel(p?.total_experience_years),
    });
  }, [profile.isPending, profile.data, draft.fullNameHint, isDirty, reset]);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  const persist = async (values: BasicValues): Promise<boolean> => {
    const current = profile.data;
    const next: ProfileFormValues = {
      ...profileToForm(current),
      ...splitFullName(values.fullName),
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
      return true;
    } catch {
      return false;
    }
  };

  const validated = () =>
    new Promise<boolean>((resolve) => void handleSubmit(async (v) => resolve(await persist(v)), () => resolve(false))());

  const mutationError = (create.error ?? update.error) as ApiError | null;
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
        footer={<OnboardingFooter stepIndex={0} loading={nav.busy} />}
      >
        {loadError ? <Notice tone="err">{loadError.message}</Notice> : null}
        {mutationError ? <Notice tone="err">{mutationError.message}</Notice> : null}
        <div className="photo-up">
          <div
            className="avatar-lg"
            style={photo ? { backgroundImage: `url(${photo})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
          >
            {photo ? null : initials(profile.data, user.data)}
            <span className="cam">
              <Camera className="ic ic-sm" />
            </span>
          </div>
          <div className="photo-meta">
            <b>Profile photo</b>
            <small>Profiles with a photo get 2.3× more recruiter views</small>
            <div className="photo-btns">
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => fileRef.current?.click()}>
                <Upload className="ic ic-sm" />
                Upload new
              </button>
              {photo ? (
                <button type="button" className="link-muted link-btn" onClick={() => setPhoto(null)}>
                  Remove
                </button>
              ) : null}
              <input
                ref={fileRef}
                className="file-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPhoto(URL.createObjectURL(file));
                  e.target.value = "";
                }}
              />
            </div>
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
        <div className="grid-2">
          <TextField
            id="ob-name"
            label="Full name"
            required
            icon={User}
            autoComplete="name"
            placeholder="Jessica Morgan"
            error={errors.fullName?.message ?? mutationError?.fieldErrors.first_name}
            {...register("fullName")}
          />
          <TextField
            id="ob-headline"
            label="Professional headline"
            icon={Briefcase}
            placeholder="Senior Product Designer"
            error={errors.headline?.message ?? mutationError?.fieldErrors.professional_headline}
            {...register("headline")}
          />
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
                <span className="cc">
                  <select aria-label="Country calling code" {...register("dial")}>
                    {DIAL_CODES.map((d) => (
                      <option key={d} value={`+${d}`}>
                        +{d}
                      </option>
                    ))}
                  </select>
                </span>
              }
            >
              <input id="ob-phone" type="tel" autoComplete="tel-national" placeholder="(415) 555-0142" {...register("phone")} />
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
          <SelectField
            id="ob-experience"
            label="Total experience"
            icon={Clock}
            options={EXPERIENCE}
            placeholder="Select"
            {...register("totalExperience")}
          />
        </div>
      </OnboardingShell>
    </form>
  );
}
