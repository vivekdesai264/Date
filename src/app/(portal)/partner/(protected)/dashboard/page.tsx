import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerDashboardView } from "@/portals/modules/PartnerViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function PartnerDashboardPage() {
  await requireServerPortalSession("partner", "/partner/dashboard", [
    "PARTNER_OWNER",
  ]);
  return (
    <PortalShell
      title="Partner Owner Overview"
      subtitle="Venue check-ins, discounted diner spend & commission payouts."
    >
      <PartnerDashboardView />
    </PortalShell>
  );
}
