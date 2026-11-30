import type { Metadata } from "next";
import { DatePlanDetailScreen } from "@/components/v2/screens/planner/DatePlanDetailScreen";

export const metadata: Metadata = {
  title: "Coffee, then a gig",
  description: "Date Planner itinerary on Date².",
};

export default function DatePlannerPage() {
  return <DatePlanDetailScreen />;
}
