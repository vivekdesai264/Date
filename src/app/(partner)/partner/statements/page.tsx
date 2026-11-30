"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function StatementsPage() {
  return (
    <ModulePlaceholder
      moduleName="M5: Commission Statement Ledger"
      stageName="Coming in Stage 6"
      weeks="Weeks 12–14"
      description="Monthly partner statements with redeemed diner footfall, total check volumes, and 10%–15% platform referral commission liability."
      features={[
        "Monthly aggregated statement view with breakdown of verified diners",
        "Transparent commission calculation (10% standard tier on redeemed vouchers)",
        "GST-compliant downloadable PDF & CSV tax invoices",
        "Payment reconciliation status: Pending, Settled, In Dispute",
        "Historical footfall trend analytics across dining time slots",
      ]}
      backLink="/partner"
      backText="Return to Partner Dashboard"
    />
  );
}
