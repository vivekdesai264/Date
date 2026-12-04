import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { SuperPartnersView } from "@/portals/modules/SuperAdminViews";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function SuperAdminPartnersPage() {
  await requireServerPortalSession("admin", "/admin/super/partners", [
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Partner Venue Snapshots"
      subtitle="Read-only overview of partner spend bands, safety badges & bookings."
    >
      <SuperPartnersView />
    </AdminShell>
  );
}
