import type { Metadata } from "next";
import { HeroMeadowLanding } from "@/components/auth/HeroMeadowLanding";

export const metadata: Metadata = {
  title: "DaTe² — Talk to real souls!",
  description:
    "Talk to real souls! Verified profiles, AI Date Planner, Voice Bios, and Vanish Chat on Date².",
};

/**
 * Root landing page (`/`): always renders the full-screen sunlit meadow welcome
 * landing experience on load or refresh without auto-redirecting to `/home`.
 */
export default function RootLandingPage() {
  return <HeroMeadowLanding />;
}
