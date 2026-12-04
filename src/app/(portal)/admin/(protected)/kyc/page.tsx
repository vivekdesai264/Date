import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { KycPortalView } from "@/portals/modules/KycPortalView";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminKycPage() {
  await requireServerPortalSession("admin", "/admin/kyc", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="KYC Verification Queue"
      subtitle="OCR field verification, confidence scoring & append-only decisions."
    >
      <KycPortalView />
    </AdminShell>
  );
}
