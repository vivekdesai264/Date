import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SosPortalView } from "@/portals/modules/SosPortalView";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminSosPage() {
  await requireServerPortalSession("admin", "/admin/sos", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Live SOS Emergency Dispatch"
      subtitle="Interactive city-grid POI monitor, GPS trails & escrow freeze controls."
    >
      <SosPortalView />
    </AdminShell>
  );
}
