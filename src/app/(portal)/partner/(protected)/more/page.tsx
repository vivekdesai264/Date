import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerMoreHubView } from "@/components/partner/PartnerAccountViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerMorePage() {
  await requireServerPortalSession("partner", "/partner/more", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="STUDIO MORE"
      title="Profile, Analytics & Support"
      subtitle="Quick navigation to Venue Studio, Analytics, Settings & Partner Support."
    >
      <PartnerMoreHubView />
    </PartnerShell>
  );
}
