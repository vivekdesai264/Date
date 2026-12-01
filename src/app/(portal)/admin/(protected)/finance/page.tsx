import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { FinancePortalView } from "@/portals/modules/FinancePortalView";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function AdminFinancePage() {
  await requireServerPortalSession("admin", "/admin/finance", [
    "FINANCE_OPS",
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Micro-Subscriptions, Escrow & Ledger"
      subtitle="Double-entry clearing, Razorpay settlements, 80/20 splits & refunds."
    >
      <FinancePortalView />
    </PortalShell>
  );
}
