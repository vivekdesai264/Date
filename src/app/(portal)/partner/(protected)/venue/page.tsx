import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerVenueStudioView } from "@/portals/modules/PartnerViews";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function PartnerVenuePage() {
  await requireServerPortalSession("partner", "/partner/venue", [
    "PARTNER_OWNER",
  ]);
  return (
    <PortalShell
      title="Venue Onboarding & Profile Studio"
      subtitle="Neighborhoods, SVG coordinates, ₹500–₹5,000 spend bands & safety badges."
    >
      <PartnerVenueStudioView />
    </PortalShell>
  );
}
