import React from "react";
import type { Metadata } from "next";
import { ProfilePromptsViewV2 } from "@/components/v2/ProfilePromptsViewV2";

export const metadata: Metadata = {
  title: "Edit Profile Prompt",
  description: "Choose a profile prompt and customize your answer.",
};

export default function ProfilePromptsPage() {
  return <ProfilePromptsViewV2 />;
}
