import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperOverviewView } from "@/portals/modules/SuperAdminViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function SuperAdminOverviewPage() {
  await requireServerPortalSession("admin", "/admin/super", ["SUPER_ADMIN"]);
  return (
    <PortalShell
      title="Super Admin System Overview"
      subtitle="Read-only cross-module governance snapshot across all Indian launch cities."
    >
      <SuperOverviewView />
    </PortalShell>
  );
}
