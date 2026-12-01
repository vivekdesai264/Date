import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SosPortalView } from "@/portals/modules/SosPortalView";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function AdminSosPage() {
  await requireServerPortalSession("admin", "/admin/sos", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Live SOS Emergency Dispatch"
      subtitle="Interactive city-grid POI monitor, GPS trails & escrow freeze controls."
    >
      <SosPortalView />
    </PortalShell>
  );
}
