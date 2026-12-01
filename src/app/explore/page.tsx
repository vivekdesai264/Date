import type { Metadata } from "next";
import { ProtectedExplore } from "@/components/v2/ProtectedExplore";

export const metadata: Metadata = {
  title: "Explore",
  description: "Discover verified people nearby on Date².",
};

export default function ExplorePage() {
  return <ProtectedExplore />;
}
