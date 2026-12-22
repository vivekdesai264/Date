import type { Metadata, Viewport } from "next";
import "./globals.css";
import "@/styles/clientTheme.css";
import "@/styles/date2-discover-theme.css";

export const metadata: Metadata = {
  title: {
    default: "DaTe² — Date Smart • Connect Meaningfully",
    template: "%s | DaTe²",
  },
  description:
    "Inclusive Romance & Verified Companionship. Sign in or create your DaTe² account.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="overflow-x-hidden">
      <body className="min-h-[100dvh] overflow-x-hidden font-sans text-[var(--ink)] antialiased selection:bg-[var(--lime-soft)] selection:text-[var(--ink)]">
        {children}
      </body>
    </html>
  );
}
