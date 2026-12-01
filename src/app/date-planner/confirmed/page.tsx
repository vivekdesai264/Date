import type { Metadata } from "next";
import { DateConfirmedScreen } from "@/components/v2/screens/planner/DateConfirmedScreen";

export const metadata: Metadata = {
  title: "It’s a date. – Date Planner",
  description: "Both of you accepted the date plan on Date².",
};

export default function DatePlannerConfirmedPage() {
  return <DateConfirmedScreen />;
}
