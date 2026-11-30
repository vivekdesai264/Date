import type { Metadata } from "next";
import { AboutYouStep1Screen } from "@/components/v2/screens/onboarding/AboutYouStep1Screen";

export const metadata: Metadata = {
  title: "About you – How do you identify?",
  description: "Tell Date² how you identify — step 1 of 3.",
};

export default function PersonalInfoPage() {
  return <AboutYouStep1Screen />;
}
