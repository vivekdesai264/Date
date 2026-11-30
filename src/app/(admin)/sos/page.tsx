"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function SosPage() {
  return (
    <ModulePlaceholder
      moduleName="M4: Live SOS Emergency Dispatch Map"
      stageName="Coming in Stage 5"
      weeks="Weeks 11–14"
      description="Real-time companion safety telemetry, POI geofence boundaries, audio siren alarms, and one-click escrow dispute freeze."
      features={[
        "Interactive Mapbox / Google Maps JS tracking active companion bookings",
        "Gesture-unlocked emergency audio alert siren",
        "High-priority SOS Escalation Drawer with live GPS breadcrumb trails",
        "Emergency contact dispatch and safe location routing",
        "Immediate double-entry escrow dispute freeze control",
        "Connection lost detection and stale feed warnings",
      ]}
    />
  );
}
