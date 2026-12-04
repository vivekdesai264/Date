import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { FinancePortalView } from "@/portals/modules/FinancePortalView";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminFinancePage() {
  await requireServerPortalSession("admin", "/admin/finance", [
    "FINANCE_OPS",
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Micro-Subscriptions, Escrow & Ledger"
      subtitle="Double-entry clearing, Razorpay settlements, 80/20 splits & refunds."
    >
      <FinancePortalView />
    </AdminShell>
  );
}
