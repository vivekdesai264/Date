import React from "react";
import type { Metadata } from "next";
import { PrivacySettingsViewV2 } from "@/components/v2/PrivacySettingsViewV2";

export const metadata: Metadata = {
  title: "Privacy Settings",
  description: "Pause or resume your profile visibility in discovery.",
};

export default function PrivacyPage() {
  return <PrivacySettingsViewV2 />;
}
