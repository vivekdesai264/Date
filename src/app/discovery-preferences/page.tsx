import type { Metadata } from "next";
import { DiscoveryPreferencesViewV2 } from "@/components/v2/DiscoveryPreferencesViewV2";

export const metadata: Metadata = {
  title: "Discovery Preferences",
  description: "Fine-tune distance, age range, intention, and shared interests.",
};

export default function DiscoveryPreferencesPage() {
  return <DiscoveryPreferencesViewV2 />;
}
