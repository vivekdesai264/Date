import React from "react";
import type { Metadata } from "next";
import { ProfileViewV2 } from "@/components/v2/ProfileViewV2";

export const metadata: Metadata = {
  title: "Profile",
  description: "Manage your Date2 profile, prompts, discovery preferences, and privacy settings.",
};

export default function ProfilePage() {
  return <ProfileViewV2 />;
}
