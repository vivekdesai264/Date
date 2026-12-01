"use client";

import React from "react";
import { can, isReadOnlySession, type Permission } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";

interface CanProps {
  permission: Permission;
  mode?: "hide" | "disable";
  children: React.ReactElement<{
    disabled?: boolean;
    title?: string;
    "aria-disabled"?: boolean;
  }>;
}

export function Can({ permission, mode = "disable", children }: CanProps) {
  const { session } = usePortalSession();
  const allowed = can(session, permission);

  if (allowed) {
    return children;
  }

  if (mode === "hide") {
    return null;
  }

  const label = isReadOnlySession(session)
    ? "Read-only (Super Admin oversight)"
    : `Requires ${permission} permission`;

  return (
    <span className="inline-flex items-center gap-1.5" title={label}>
      {React.cloneElement(children, {
        disabled: true,
        "aria-disabled": true,
        title: label,
      })}
      {isReadOnlySession(session) && (
        <span className="rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] px-2 py-0.5 text-xs font-semibold text-[var(--p-ink)]">
          Read-only
        </span>
      )}
    </span>
  );
}
