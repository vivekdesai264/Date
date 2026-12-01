import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperPartnersView } from "@/portals/modules/SuperAdminViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function SuperAdminPartnersPage() {
  await requireServerPortalSession("admin", "/admin/super/partners", [
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Partner Venue Snapshots"
      subtitle="Read-only overview of partner spend bands, safety badges & bookings."
    >
      <SuperPartnersView />
    </PortalShell>
  );
}
