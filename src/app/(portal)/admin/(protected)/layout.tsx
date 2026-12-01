import React from "react";
import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PortalGuard } from "@/portals/guards/PortalGuard";
import { PortalSessionProvider } from "@/portals/guards/PortalSessionContext";

export const dynamic = "force-dynamic";

export default async function AdminProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireServerPortalSession("admin");
  return (
    <PortalSessionProvider initialSession={session}>
      <PortalGuard portal="admin">{children}</PortalGuard>
    </PortalSessionProvider>
  );
}
