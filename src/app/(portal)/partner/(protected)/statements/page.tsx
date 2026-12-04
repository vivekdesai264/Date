import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerStatementsView } from "@/portals/modules/PartnerViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerStatementsPage() {
  await requireServerPortalSession("partner", "/partner/statements", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="COMMISSION STATEMENTS"
      title="Monthly Commission Statements"
      subtitle="Redeemed footfall, 10–15% commission owed, printable view & CSV export."
    >
      <PartnerStatementsView />
    </PartnerShell>
  );
}
