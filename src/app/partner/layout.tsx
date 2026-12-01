import React from "react";
import type { Metadata } from "next";
import { PartnerShell } from "@/components/partner/PartnerShell";

export const metadata: Metadata = {
  title: "Partner Cafe Portal",
  description: "Date² Partner Cafe onboarding, voucher validator, and commission statements.",
};

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PartnerShell>{children}</PartnerShell>;
}
