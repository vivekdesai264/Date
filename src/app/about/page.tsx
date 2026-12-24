import type { Metadata } from "next";
import { AboutView } from "@/components/settings/AboutView";

export const metadata: Metadata = {
  title: "About Date²",
  description: "Learn about Date² values and web demo capabilities.",
};

export default function AboutPage() {
  return <AboutView />;
}
