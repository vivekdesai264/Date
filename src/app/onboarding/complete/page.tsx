import type { Metadata } from "next";
import { AboutYouStep3Screen } from "@/components/v2/screens/onboarding/AboutYouStep3Screen";

export const metadata: Metadata = {
  title: "About you – What’s your thing?",
  description: "Pick at least 3 interests to get started on Date².",
};

export default function OnboardingCompletePage() {
  return <AboutYouStep3Screen />;
}
