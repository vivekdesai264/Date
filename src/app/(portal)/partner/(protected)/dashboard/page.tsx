import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerDashboardView } from "@/portals/modules/PartnerViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerDashboardPage() {
  await requireServerPortalSession("partner", "/partner/dashboard", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="YOUR SPACE"
      title="Partner Owner Overview"
      subtitle="Venue check-ins, discounted diner spend & commission payouts."
    >
      <PartnerDashboardView />
    </PartnerShell>
  );
}
