import type { Metadata } from "next";
import { CompanionMarketplaceV2 } from "@/components/companions/CompanionMarketplaceV2";

export const metadata: Metadata = {
  title: "Companion Marketplace",
  description: "Platonic public-venue companions with Demo Safety Escrow on Date².",
};

export default function CompanionsPage() {
  return <CompanionMarketplaceV2 />;
}
