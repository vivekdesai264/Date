import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerHelpView } from "@/components/partner/PartnerAccountViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerHelpPage() {
  await requireServerPortalSession("partner", "/partner/help", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="HELP & SUPPORT"
      title="Partner Support Center"
      subtitle="Onboarding checklist, settlement FAQs & priority support tickets."
    >
      <PartnerHelpView />
    </PartnerShell>
  );
}
