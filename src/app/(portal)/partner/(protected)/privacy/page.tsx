import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerPrivacyView } from "@/components/partner/PartnerAccountViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerPrivacyPage() {
  await requireServerPortalSession("partner", "/partner/privacy", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="PRIVACY & SECURITY"
      title="Sessions & Partner Data Export"
      subtitle="Review signed-in venue devices and download your partner archive."
    >
      <PartnerPrivacyView />
    </PartnerShell>
  );
}
