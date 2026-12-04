import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperOverviewView } from "@/portals/modules/SuperAdminViews";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function SuperAdminOverviewPage() {
  await requireServerPortalSession("admin", "/admin/super", ["SUPER_ADMIN"]);
  return (
    <AdminShell
      title="Super Admin System Overview"
      subtitle="Read-only cross-module governance snapshot across all Indian launch cities."
    >
      <SuperOverviewView />
    </AdminShell>
  );
}
