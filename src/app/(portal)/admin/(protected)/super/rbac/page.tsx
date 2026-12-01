import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperRbacView } from "@/portals/modules/SuperAdminViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function SuperAdminRbacPage() {
  await requireServerPortalSession("admin", "/admin/super/rbac", ["SUPER_ADMIN"]);
  return (
    <PortalShell
      title="RBAC Role-Permission Matrix"
      subtitle="Read-only permission source of truth across Admin & Partner portals."
    >
      <SuperRbacView />
    </PortalShell>
  );
}
