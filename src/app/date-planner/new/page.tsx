import type { Metadata } from "next";
import { DatePlannerFormScreen } from "@/components/v2/screens/planner/DatePlannerFormScreen";

export const metadata: Metadata = {
  title: "Make it a date. – Date Planner",
  description: "Pick details to generate a date plan on Date².",
};

export default function DatePlannerNewPage() {
  return <DatePlannerFormScreen />;
}
