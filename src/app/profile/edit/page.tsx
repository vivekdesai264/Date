import type { Metadata } from "next";
import { EditProfileScreen } from "@/components/profile/ProfileSubScreens";

export const metadata: Metadata = {
  title: "Edit Profile",
  description: "Edit your profile photos, bio, prompt, and interests on Date².",
};

export default function EditProfilePage() {
  return <EditProfileScreen />;
}
