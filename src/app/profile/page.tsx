import type { Metadata } from "next";
import { ProfileV2Screen } from "@/components/v2/screens/profile/ProfileV2Screen";

export const metadata: Metadata = {
  title: "My Profile – Date²",
  description: "Manage your profile, prompts, preferences, and privacy on Date².",
};

export default function ProfilePage() {
  return <ProfileV2Screen />;
}
