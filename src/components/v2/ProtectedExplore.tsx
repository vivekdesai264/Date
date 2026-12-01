"use client";

import React from "react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ExploreViewV2 } from "./ExploreViewV2";

export function ProtectedExplore() {
  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => <ExploreViewV2 username={user?.username} />}
    </OnboardingGuard>
  );
}
