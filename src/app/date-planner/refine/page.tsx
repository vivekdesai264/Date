import type { Metadata } from "next";
import { RefinePlanScreen } from "@/components/v2/screens/planner/RefinePlanScreen";

export const metadata: Metadata = {
  title: "Refine the plan – Date Planner",
  description: "Share what you'd like to adjust in your date plan on Date².",
};

export default function DatePlannerRefinePage() {
  return <RefinePlanScreen />;
}
