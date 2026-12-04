import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperRbacView } from "@/portals/modules/SuperAdminViews";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function SuperAdminRbacPage() {
  await requireServerPortalSession("admin", "/admin/super/rbac", ["SUPER_ADMIN"]);
  return (
    <AdminShell
      title="RBAC Role-Permission Matrix"
      subtitle="Read-only permission source of truth across Admin & Partner portals."
    >
      <SuperRbacView />
    </AdminShell>
  );
}
