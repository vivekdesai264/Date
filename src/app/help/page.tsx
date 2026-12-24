import type { Metadata } from "next";
import { HelpSupportView } from "@/components/settings/HelpSupportView";

export const metadata: Metadata = {
  title: "Help & Safety",
  description: "Emergency safety contacts, web FAQs, and device-local support notes.",
};

export default function HelpPage() {
  return <HelpSupportView />;
}
