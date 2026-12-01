import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerStatementsView } from "@/portals/modules/PartnerViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function PartnerStatementsPage() {
  await requireServerPortalSession("partner", "/partner/statements", [
    "PARTNER_OWNER",
  ]);
  return (
    <PortalShell
      title="Monthly Commission Statements"
      subtitle="Redeemed footfall, 10–15% commission owed & downloadable CSV summaries."
    >
      <PartnerStatementsView />
    </PortalShell>
  );
}
