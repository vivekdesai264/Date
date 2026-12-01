import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { KycPortalView } from "@/portals/modules/KycPortalView";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function AdminKycPage() {
  await requireServerPortalSession("admin", "/admin/kyc", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="KYC Verification Queue"
      subtitle="OCR field verification, confidence scoring & append-only decisions."
    >
      <KycPortalView />
    </PortalShell>
  );
}
