import { AdminLoginShell } from "@/components/admin/AdminLoginShell";
import { RoleLoginCard } from "@/portals/components/auth/RoleLoginCard";

export default function SuperAdminLoginPage() {
  return (
    <AdminLoginShell role="SUPER_ADMIN">
      <RoleLoginCard role="SUPER_ADMIN" />
    </AdminLoginShell>
  );
}
