import type { Metadata } from "next";
import { FeedViewV2 } from "@/components/feed/FeedViewV2";

export const metadata: Metadata = {
  title: "Feed & Moments",
  description: "Community moments, 24-hour stories, and active matched connections.",
};

export default function FeedPage() {
  return <FeedViewV2 />;
}
