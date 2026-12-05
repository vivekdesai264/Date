"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function StaffPage() {
  return (
    <ModulePlaceholder
      moduleName="Venue Staff & Validator Access"
      stageName="Coming in Stage 6"
      weeks="Weeks 12–14"
      description="Manage front-of-house staff permissions: invite floor servers with restricted VENUE_STAFF validator roles."
      features={[
        "Staff member list with role badges (VENUE_OWNER vs VENUE_STAFF)",
        "Send invite links via SMS / WhatsApp to floor staff",
        "Dedicated shift-based validator sessions (12-hour persistent token)",
        "Instant staff access revocation",
      ]}
      backLink="/partner"
      backText="Return to Partner Dashboard"
    />
  );
}
