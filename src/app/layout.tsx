import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Date² — Date Smart • Connect Meaningfully",
    template: "%s | Date²",
  },
  description:
    "Inclusive Romance & Verified Companionship. Sign in or create your Date² account.",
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
      <body className="min-h-[100dvh] overflow-x-hidden font-helvetica text-date2-ink antialiased selection:bg-date2-paleLavender selection:text-date2-midnight">
        {children}
      </body>
    </html>
  );
}
