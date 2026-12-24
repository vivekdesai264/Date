import type { Metadata } from "next";
import { CompanionDetailView } from "@/components/companions/CompanionDetailView";

export const metadata: Metadata = {
  title: "Companion Profile",
  description: "View companion bio, verified badges, reviews, and Demo rates.",
};

export default async function CompanionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CompanionDetailView companionId={id} />;
}
