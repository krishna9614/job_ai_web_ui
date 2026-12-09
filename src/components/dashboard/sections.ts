import { Globe, IdCard, MapPin, type LucideIcon } from "lucide-react";
import { sectionEditHref } from "@/components/onboarding/steps";
import type { EmptyState } from "./section-parts";

export type SectionId = "personal" | "contact" | "links";

export interface ProfileSection {
  id: SectionId;
  title: string;
  caption: string;
  icon: LucideIcon;
  /** Opens only this section's form; saving returns to My Profile. */
  editHref: string;
  /** Shown instead of the details when none of them are filled in. */
  empty?: EmptyState;
}

export const PROFILE_SECTIONS: ProfileSection[] = [
  {
    id: "personal",
    title: "Personal information",
    caption: "How you appear to recruiters",
    icon: IdCard,
    editHref: sectionEditHref("personal"),
  },
  {
    id: "contact",
    title: "Contact & location",
    caption: "Where employers can reach you",
    icon: MapPin,
    editHref: sectionEditHref("contact"),
    empty: {
      title: "No contact details yet",
      description: "Add your phone number and location so employers can reach you.",
      action: "Add contact details",
    },
  },
  {
    id: "links",
    title: "Resume & online presence",
    caption: "Your resume and profiles that showcase your work",
    icon: Globe,
    editHref: sectionEditHref("links"),
    empty: {
      title: "No resume or links yet",
      description: "Upload your resume and add your LinkedIn, GitHub or portfolio to showcase your work.",
      action: "Add resume & links",
    },
  },
];
