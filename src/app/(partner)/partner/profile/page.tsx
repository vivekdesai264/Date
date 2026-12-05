"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function ProfilePage() {
  return (
    <ModulePlaceholder
      moduleName="Venue Profile & Queer-Friendly Safety Badges"
      stageName="Coming in Stage 6"
      weeks="Weeks 12–14"
      description="Venue location coordinates, spend tiers (₹500–₹5,000 for two), dietary options, and verified queer-friendly inclusion badges."
      features={[
        "Interactive map pin picker to set exact venue latitude & longitude",
        "Average spend tier selector within ₹500–₹5,000 range",
        "Dietary tags (Vegan, Jain, Halal, Gluten-Free, Organic, Pet-Friendly)",
        "Verified queer-friendly safety badge declaration and documentation upload",
        "Operating hours, peak date-night seating reservations, and contact information",
      ]}
      backLink="/partner"
      backText="Return to Partner Dashboard"
    />
  );
}
