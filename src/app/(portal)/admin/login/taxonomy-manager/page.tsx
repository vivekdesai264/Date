import { AdminLoginShell } from "@/components/admin/AdminLoginShell";
import { RoleLoginCard } from "@/portals/components/auth/RoleLoginCard";

export default function TaxonomyManagerLoginPage() {
  return (
    <AdminLoginShell role="TAXONOMY_MANAGER">
      <RoleLoginCard role="TAXONOMY_MANAGER" />
    </AdminLoginShell>
  );
}
