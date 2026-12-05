import type { Metadata } from "next";
import { UndoPassScreen } from "@/components/v2/screens/discovery/UndoPassScreen";

export const metadata: Metadata = {
  title: "Passed too fast?",
  description: "Bring the last passed profile back on Date².",
};

export default function UndoPassPage() {
  return <UndoPassScreen />;
}
