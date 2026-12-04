import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { ModerationPortalView } from "@/portals/modules/ModerationPortalView";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminModerationPage() {
  await requireServerPortalSession("admin", "/admin/moderation", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Trust & Safety Moderation"
      subtitle="Anonymized NLP text & WebRTC NSFW logs with appeal review."
    >
      <ModerationPortalView />
    </AdminShell>
  );
}
