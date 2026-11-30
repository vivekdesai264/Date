"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function OnboardingPage() {
  return (
    <ModulePlaceholder
      moduleName="Venue Onboarding & Safety Verification"
      stageName="Coming in Stage 6"
      weeks="Weeks 12–14"
      description="5-step self-onboarding wizard for partner cafes and romantic dining venues: profile, geofence, spend tiers, dietary tags, and badges."
      features={[
        "Step 1: Cafe legal details & business registration (FSSAI/GSTIN)",
        "Step 2: Map pin placement & geofenced parking coordinates",
        "Step 3: Average spend per couple tier (₹500 to ₹5,000)",
        "Step 4: Dietary & culinary preferences",
        "Step 5: Queer-friendly community charter agreement & badge declaration",
      ]}
      backLink="/partner"
      backText="Return to Partner Dashboard"
    />
  );
}
