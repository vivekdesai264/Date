import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperAuditView } from "@/portals/modules/SuperAdminViews";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function SuperAdminAuditPage() {
  await requireServerPortalSession("admin", "/admin/super/audit", [
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Global Append-Only Audit Log"
      subtitle="Immutable governance trail of KYC, moderation, SOS, taxonomy, finance & role switches."
    >
      <SuperAuditView />
    </AdminShell>
  );
}
