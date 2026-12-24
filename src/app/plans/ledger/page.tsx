import type { Metadata } from "next";
import { BillingLedgerViewV2 } from "@/components/v2/BillingLedgerViewV2";

export const metadata: Metadata = {
  title: "Billing Ledger & Mandates",
  description:
    "View Demo subscription ledger, 48-hour grace simulation, and UPI mandate controls on Date².",
};

export default function PlansLedgerPage() {
  return <BillingLedgerViewV2 />;
}
