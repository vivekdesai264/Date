import type { Metadata } from "next";
import { PlansViewV2 } from "@/components/v2/PlansViewV2";

export const metadata: Metadata = {
  title: "Subscription Plans",
  description:
    "Explore ₹50 and ₹100 UPI AutoPay micro-plans and ₹29–₹49 pay-per-plan boosts on DaTe².",
};

export default function PlansPage() {
  return <PlansViewV2 />;
}
