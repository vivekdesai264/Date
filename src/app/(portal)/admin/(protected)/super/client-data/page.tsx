import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperClientDataView } from "@/portals/modules/SuperAdminViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function SuperAdminClientDataPage() {
  await requireServerPortalSession("admin", "/admin/super/client-data", [
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Read-Only Client Data Adapter"
      subtitle="Anonymized live snapshot from client storage keys & read-only fixtures."
    >
      <SuperClientDataView />
    </PortalShell>
  );
}
