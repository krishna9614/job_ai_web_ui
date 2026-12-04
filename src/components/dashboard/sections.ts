import { Globe, IdCard, MapPin, type LucideIcon } from "lucide-react";

export type SectionId = "personal" | "contact" | "links";

export interface ProfileSection {
  id: SectionId;
  title: string;
  caption: string;
  icon: LucideIcon;
  /** Onboarding step that edits this section; `?from=profile` returns to My Profile on save. */
  editHref: string;
}

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: "personal",
    title: "Personal information",
    caption: "How you appear to recruiters",
    icon: IdCard,
    editHref: "/onboarding/basic?from=profile",
  },
  {
    id: "contact",
    title: "Contact & location",
    caption: "Where employers can reach you",
    icon: MapPin,
    editHref: "/onboarding/basic?from=profile",
  },
  {
    id: "links",
    title: "Resume & online presence",
    caption: "Your resume and profiles that showcase your work",
    icon: Globe,
    editHref: "/onboarding/resume?from=profile",
  },
];
