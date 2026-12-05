import type { Metadata } from "next";
import { DiscoveryFiltersScreen } from "@/components/v2/screens/discovery/DiscoveryFiltersScreen";

export const metadata: Metadata = {
  title: "Find your kind. – Discovery Preferences",
  description: "Fine-tune who shows up in Explore on Date².",
};

export default function ProfilePreferencesPage() {
  return <DiscoveryFiltersScreen />;
}
