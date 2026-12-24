import React from "react";
import type { Metadata } from "next";
import { CompanionBookV2 } from "@/components/companions/CompanionBookV2";

export const metadata: Metadata = {
  title: "Book Companion Escrow",
  description: "Confirm demo safety escrow booking and OTP arrival check-in.",
};

export default async function CompanionBookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CompanionBookV2 companionId={decodeURIComponent(id)} />;
}
