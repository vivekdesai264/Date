import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "date2 — A little closer. A lot more intentional.",
    template: "%s | date2",
  },
  description:
    "A little closer. A lot more intentional. Sign in or create your date2 account.",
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
    <html lang="en" className={`${inter.variable} overflow-x-hidden`}>
      <body className="min-h-[100dvh] overflow-x-hidden bg-[#FCFAF7] font-sans text-[15px] text-[#302436] antialiased selection:bg-[#F2ECF3] selection:text-[#302436]">
        {children}
      </body>
    </html>
  );
}
