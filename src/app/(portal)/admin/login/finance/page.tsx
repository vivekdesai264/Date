import { AdminLoginShell } from "@/components/admin/AdminLoginShell";
import { RoleLoginCard } from "@/portals/components/auth/RoleLoginCard";

export default function FinanceOpsLoginPage() {
  return (
    <AdminLoginShell role="FINANCE_OPS">
      <RoleLoginCard role="FINANCE_OPS" />
    </AdminLoginShell>
  );
}
