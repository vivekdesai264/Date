import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerAnalyticsView } from "@/portals/modules/PartnerViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerAnalyticsPage() {
  await requireServerPortalSession("partner", "/partner/analytics", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="PHASE 4 · ROI ANALYTICS"
      title="Partner ROI Analytics"
      subtitle="Diner footfall trajectory, spend per visit & net revenue retained."
    >
      <PartnerAnalyticsView />
    </PartnerShell>
  );
}
