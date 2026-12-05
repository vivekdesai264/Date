import type { Metadata } from "next";
import { AboutYouStep2Screen } from "@/components/v2/screens/onboarding/AboutYouStep2Screen";

export const metadata: Metadata = {
  title: "About you – Who would you meet?",
  description: "Tell Date² who you'd like to meet — step 2 of 3.",
};

export default function OnboardingPhotosPage() {
  return <AboutYouStep2Screen />;
}
