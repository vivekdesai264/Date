import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperClientDataView } from "@/portals/modules/SuperAdminViews";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function SuperAdminClientDataPage() {
  await requireServerPortalSession("admin", "/admin/super/client-data", [
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Read-Only Client Data Adapter"
      subtitle="Anonymized live snapshot from client storage keys & read-only fixtures."
    >
      <SuperClientDataView />
    </AdminShell>
  );
}
