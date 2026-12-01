import type { Metadata } from "next";
import { LikesViewV2 } from "@/components/v2/LikesViewV2";

export const metadata: Metadata = {
  title: "Likes",
  description: "See who liked you on Date².",
};

export default function LikesPage() {
  return <LikesViewV2 />;
}
