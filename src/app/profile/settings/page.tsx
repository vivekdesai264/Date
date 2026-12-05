import type { Metadata } from "next";
import { SettingsV2Screen } from "@/components/v2/screens/profile/SettingsV2Screen";

export const metadata: Metadata = {
  title: "Privacy & Settings – Date²",
  description: "Manage privacy controls and discovery pause on Date².",
};

export default function ProfileSettingsPage() {
  return <SettingsV2Screen />;
}
