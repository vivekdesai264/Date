import type { Metadata } from "next";
import { LikesV2Screen } from "@/components/v2/screens/discovery/LikesV2Screen";

export const metadata: Metadata = {
  title: "Likes – Someone noticed you.",
  description: "People who liked your profile on Date².",
};

export default function LikesPage() {
  return <LikesV2Screen />;
}
