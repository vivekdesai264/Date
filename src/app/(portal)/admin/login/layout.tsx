import React from "react";
import "@/components/admin/admin-theme.css";

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div data-admin-theme="">{children}</div>;
}
