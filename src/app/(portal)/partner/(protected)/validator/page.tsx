import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerValidatorView } from "@/portals/modules/PartnerViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerValidatorPage() {
  await requireServerPortalSession("partner", "/partner/validator", [
    "PARTNER_OWNER",
    "PARTNER_STAFF",
  ]);
  return (
    <PartnerShell
      eyebrow="VOUCHER CHECK-IN"
      title="Voucher Check-In Validator"
      subtitle="Mobile-first QR scan & server-validated 10% instant discount."
    >
      <PartnerValidatorView />
    </PartnerShell>
  );
}
