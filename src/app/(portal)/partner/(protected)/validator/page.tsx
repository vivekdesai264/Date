import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerValidatorView } from "@/portals/modules/PartnerViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function PartnerValidatorPage() {
  await requireServerPortalSession("partner", "/partner/validator", [
    "PARTNER_OWNER",
    "PARTNER_STAFF",
  ]);
  return (
    <PortalShell
      title="Voucher Check-In Validator"
      subtitle="Mobile-first QR scan & server-validated 10% instant discount."
    >
      <PartnerValidatorView />
    </PortalShell>
  );
}
