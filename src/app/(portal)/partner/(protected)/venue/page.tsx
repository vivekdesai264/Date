import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerVenueStudioView } from "@/portals/modules/PartnerViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerVenuePage() {
  await requireServerPortalSession("partner", "/partner/venue", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="VENUE ONBOARDING"
      title="Venue Onboarding & Profile Studio"
      subtitle="4-step setup: details, coordinates pin, ₹500–₹5,000 spend tiers & safety badges."
    >
      <PartnerVenueStudioView />
    </PartnerShell>
  );
}
