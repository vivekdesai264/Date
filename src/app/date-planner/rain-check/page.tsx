import type { Metadata } from "next";
import { RainCheckScreen } from "@/components/v2/screens/planner/RainCheckScreen";

export const metadata: Metadata = {
  title: "Need a rain check? – Date Planner",
  description: "Suggest a new time for your date plan on Date².",
};

export default function DatePlannerRainCheckPage() {
  return <RainCheckScreen />;
}
