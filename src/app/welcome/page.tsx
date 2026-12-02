import type { Metadata } from "next";
import { HeroMeadowLanding } from "@/components/auth/HeroMeadowLanding";

export const metadata: Metadata = {
  title: "DaTe² — Talk to real souls!",
  description:
    "Talk to real souls! Verified profiles, AI Date Planner, Voice Bios, and Vanish Chat on Date².",
};

export default function WelcomePage() {
  return <HeroMeadowLanding />;
}
