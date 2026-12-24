import type { Metadata } from "next";
import { NotificationsView } from "@/components/settings/NotificationsView";

export const metadata: Metadata = {
  title: "Notifications",
  description: "In-app notifications from real activity on this device.",
};

export default function NotificationsPage() {
  return <NotificationsView />;
}
