import React from "react";
import "@/components/partner/partner-theme.css";
import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PortalGuard } from "@/portals/guards/PortalGuard";
import { PortalSessionProvider } from "@/portals/guards/PortalSessionContext";

export const dynamic = "force-dynamic";

export default async function PartnerProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireServerPortalSession("partner");
  return (
    <PortalSessionProvider initialSession={session}>
      <PortalGuard portal="partner">
        <div data-partner-theme="">{children}</div>
      </PortalGuard>
    </PortalSessionProvider>
  );
}
