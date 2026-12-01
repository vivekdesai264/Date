"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { canAccessRoute, getEffectiveRole, getHomeForRole } from "@/portals/auth/permissions";
import { getDefaultLoginForPath, type PortalType, type Role } from "@/portals/auth/roles";
import { usePortalSession } from "./PortalSessionContext";

interface PortalGuardProps {
  portal: PortalType;
  allowedRoles?: readonly Role[];
  children: React.ReactNode;
}

/**
 * Client-side route guard paired with server cookie verification in portal
 * layouts & pages (fallback layer because src/middleware.ts is absent).
 */
export function PortalGuard({
  portal,
  allowedRoles,
  children,
}: PortalGuardProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { session } = usePortalSession();
  const effectiveRole = getEffectiveRole(session);

  const portalMatch = session.portal === portal;
  const routeMatch = allowedRoles
    ? allowedRoles.includes(effectiveRole)
    : canAccessRoute(effectiveRole, pathname);

  useEffect(() => {
    if (!session) {
      router.replace(getDefaultLoginForPath(pathname));
      return;
    }
    if (!portalMatch || !routeMatch) {
      const home = getHomeForRole(effectiveRole);
      const params = new URLSearchParams({
        role: effectiveRole,
        home,
        from: pathname,
      });
      router.replace(`/access-denied?${params.toString()}`);
    }
  }, [session, portalMatch, routeMatch, effectiveRole, pathname, router]);

  if (!portalMatch || !routeMatch) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6 text-sm text-[var(--p-slate)]">
        Verifying portal permissions...
      </div>
    );
  }

  return <>{children}</>;
}
