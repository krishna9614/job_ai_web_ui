import { Award, Briefcase, Code, FileText, Target, User, type LucideIcon } from "lucide-react";

export interface OnboardingStep {
  slug: string;
  label: string;
  icon: LucideIcon;
  strength: number;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { slug: "basic", label: "Basic Info", icon: User, strength: 15 },
  { slug: "preferences", label: "Preferences", icon: Target, strength: 32 },
  { slug: "experience", label: "Experience", icon: Briefcase, strength: 48 },
  { slug: "skills", label: "Skills", icon: Code, strength: 64 },
  { slug: "resume", label: "Resume", icon: FileText, strength: 82 },
  { slug: "additional", label: "Additional", icon: Award, strength: 92 },
];

export function stepHref(index: number): string {
  const step = ONBOARDING_STEPS[index];
  return step ? `/onboarding/${step.slug}` : "/onboarding/complete";
}

export function strengthLabel(p: number): string {
  if (p < 30) return "Getting started";
  if (p < 80) return "Looking good";
  if (p < 100) return "Almost there";
  return "Complete";
}

/** My Profile sections and the step whose form edits each one (`?from=profile&section=…`). */
export const EDIT_SECTIONS = {
  personal: { step: 0, label: "Personal information" },
  contact: { step: 0, label: "Contact & location" },
  preferences: { step: 1, label: "Career preferences" },
  experience: { step: 2, label: "Work experience" },
  skills: { step: 3, label: "Skills & expertise" },
  links: { step: 4, label: "Resume & online presence" },
  education: { step: 5, label: "Education & certifications" },
  additional: { step: 5, label: "Additional information" },
} as const;
export type EditSectionId = keyof typeof EDIT_SECTIONS;

/** Opens one section's form; saving returns to My Profile. */
export const sectionEditHref = (id: EditSectionId) => `${stepHref(EDIT_SECTIONS[id].step)}?from=profile&section=${id}`;

/** A step of the guided edit from My Profile's Edit profile: Save & Continue through every step. */
export const guidedEditHref = (index: number) => `${stepHref(index)}?edit=guided`;
