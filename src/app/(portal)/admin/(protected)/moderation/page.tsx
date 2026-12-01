import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { ModerationPortalView } from "@/portals/modules/ModerationPortalView";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function AdminModerationPage() {
  await requireServerPortalSession("admin", "/admin/moderation", [
    "MODERATOR",
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Trust & Safety Moderation"
      subtitle="Anonymized NLP text & WebRTC NSFW logs with appeal review."
    >
      <ModerationPortalView />
    </PortalShell>
  );
}
