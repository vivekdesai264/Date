import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerAnalyticsView } from "@/portals/modules/PartnerViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function PartnerAnalyticsPage() {
  await requireServerPortalSession("partner", "/partner/analytics", [
    "PARTNER_OWNER",
  ]);
  return (
    <PortalShell
      title="Partner ROI Analytics"
      subtitle="Diner footfall trajectory, spend per visit & net revenue retained."
    >
      <PartnerAnalyticsView />
    </PortalShell>
  );
}
