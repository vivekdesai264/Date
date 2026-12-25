import type { Metadata } from "next";
import { PersonalInfoScreen } from "@/components/profile/ProfileSubScreens";

export const metadata: Metadata = {
  title: "Personal Information",
  description: "Update your personal info, pronouns, orientation, and visibility.",
};

export default function PersonalInfoPage() {
  return <PersonalInfoScreen />;
}
