import React from "react";
import "@/components/partner/partner-theme.css";

export default function PartnerLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div data-partner-theme="">{children}</div>;
}
