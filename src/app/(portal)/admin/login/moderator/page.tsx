import { AdminLoginShell } from "@/components/admin/AdminLoginShell";
import { RoleLoginCard } from "@/portals/components/auth/RoleLoginCard";

export default function ModeratorLoginPage() {
  return (
    <AdminLoginShell role="MODERATOR">
      <RoleLoginCard role="MODERATOR" />
    </AdminLoginShell>
  );
}
