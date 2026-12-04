import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { PartnerSettingsView } from "@/components/partner/PartnerAccountViews";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default async function PartnerSettingsPage() {
  await requireServerPortalSession("partner", "/partner/settings", [
    "PARTNER_OWNER",
  ]);
  return (
    <PartnerShell
      eyebrow="ACCOUNT SETTINGS"
      title="Partner Account & Preferences"
      subtitle="Manage studio contact details, notification alerts & credentials."
    >
      <PartnerSettingsView />
    </PartnerShell>
  );
}
