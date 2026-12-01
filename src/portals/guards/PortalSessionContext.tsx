"use client";

import React, { createContext, useContext, useState } from "react";
import type { PortalSession } from "@/portals/auth/session";
import { getEffectiveRole } from "@/portals/auth/permissions";
import type { Role } from "@/portals/auth/roles";

export type PortalCity = "ALL" | "Bengaluru" | "Pune" | "Mumbai" | "Delhi NCR";

export const PORTAL_CITIES: readonly PortalCity[] = [
  "ALL",
  "Bengaluru",
  "Pune",
  "Mumbai",
  "Delhi NCR",
] as const;

interface PortalSessionContextValue {
  session: PortalSession;
  effectiveRole: Role;
  cityFilter: PortalCity;
  setCityFilter: (city: PortalCity) => void;
  setSession: (next: PortalSession) => void;
}

const PortalSessionContext = createContext<PortalSessionContextValue | null>(
  null
);

export function PortalSessionProvider({
  initialSession,
  children,
}: {
  initialSession: PortalSession;
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<PortalSession>(initialSession);
  const [cityFilter, setCityFilter] = useState<PortalCity>("ALL");

  return (
    <PortalSessionContext.Provider
      value={{
        session,
        effectiveRole: getEffectiveRole(session),
        cityFilter,
        setCityFilter,
        setSession,
      }}
    >
      {children}
    </PortalSessionContext.Provider>
  );
}

export function usePortalSession(): PortalSessionContextValue {
  const ctx = useContext(PortalSessionContext);
  if (!ctx) {
    throw new Error("usePortalSession must be used inside PortalSessionProvider.");
  }
  return ctx;
}
