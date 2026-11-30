"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function SettingsPage() {
  return (
    <ModulePlaceholder
      moduleName="Operator Sessions & RBAC Settings"
      stageName="Core Administration"
      weeks="Stage 1–2"
      description="Operator profile details, active session management, security credentials, and Super Admin role assignments."
      features={[
        "Operator profile details (email, role badge, assigned permissions)",
        "Active session viewer with IP, device, and expiration times",
        "MFA device management and backup recovery code re-generation",
        "Role-Based Access Control (RBAC) matrix inspection",
        "Idle timeout configuration (14-min warning, 15-min auto sign-out)",
      ]}
    />
  );
}
