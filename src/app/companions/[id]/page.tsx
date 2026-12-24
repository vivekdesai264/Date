import React from "react";
import type { Metadata } from "next";
import { CompanionDetailV2 } from "@/components/companions/CompanionDetailV2";

export const metadata: Metadata = {
  title: "Companion Details",
  description: "View companion reviews, specialties, and demo escrow booking details.",
};

export default async function CompanionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CompanionDetailV2 companionId={decodeURIComponent(id)} />;
}
