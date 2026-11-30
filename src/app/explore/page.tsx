import type { Metadata } from "next";
import { ExploreV2Screen } from "@/components/v2/screens/discovery/ExploreV2Screen";

export const metadata: Metadata = {
  title: "Explore – Discovery",
  description: "Discover verified people nearby on Date².",
};

export default function ExplorePage() {
  return <ExploreV2Screen />;
}
