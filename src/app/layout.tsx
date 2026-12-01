import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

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
    <html
      lang="en"
      className={`${plusJakarta.variable} ${inter.variable} overflow-x-hidden`}
    >
      <body className="min-h-[100dvh] overflow-x-hidden font-sans text-[#1C2134] antialiased selection:bg-[#D6EEF8] selection:text-[#1C2134]">
        {children}
      </body>
    </html>
  );
}
