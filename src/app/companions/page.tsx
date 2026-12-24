import type { Metadata } from "next";
import { CompanionMarketplaceView } from "@/components/companions/CompanionMarketplaceView";

export const metadata: Metadata = {
  title: "Companions Marketplace",
  description:
    "Browse KYC-verified platonic companions with Demo safety escrow on Date².",
};

export default function CompanionsPage() {
  return <CompanionMarketplaceView />;
}
