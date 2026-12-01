import type { Metadata } from "next";
import "@/portals/theme/tokens.css";

export const metadata: Metadata = {
  title: {
    default: "date² Operations & Partner Portals",
    template: "%s | date² Portals",
  },
};

export default function PortalRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      data-portal=""
      className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--p-warm-paper)] text-[var(--p-ink)] antialiased"
    >
      {children}
    </div>
  );
}
