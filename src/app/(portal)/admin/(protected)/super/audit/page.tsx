import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperAuditView } from "@/portals/modules/SuperAdminViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function SuperAdminAuditPage() {
  await requireServerPortalSession("admin", "/admin/super/audit", [
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Global Append-Only Audit Log"
      subtitle="Immutable governance trail of KYC, moderation, SOS, taxonomy, finance & role switches."
    >
      <SuperAuditView />
    </PortalShell>
  );
}
