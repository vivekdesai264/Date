import type { Metadata } from "next";
import { FeedViewV2 } from "@/components/feed/FeedViewV2";

export const metadata: Metadata = {
  title: "Social Feed",
  description: "Stories, active friends, and community moments on Date².",
};

export default function FeedPage() {
  return <FeedViewV2 />;
}
