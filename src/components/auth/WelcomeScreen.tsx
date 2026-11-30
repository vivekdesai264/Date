"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Heart,
  Link2,
  Puzzle,
  Search,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { signInWithDemoAccount } from "@/lib/local/localDataLayer";
import { Date2Logo } from "./Date2Logo";

const TRUST_PILLARS = [
  {
    label: "100% Verified",
    icon: ShieldCheck,
    bgClass: "bg-[#E6F4EE] text-[#1D7A56]",
  },
  {
    label: "Affirming Spaces",
    icon: Heart,
    bgClass: "bg-[#FEECE7] text-[#F4693E]",
  },
  {
    label: "Safety Escrow",
    icon: Shield,
    bgClass: "bg-[#E8F0FE] text-[#165CE0]",
  },
] as const;

export function WelcomeScreen() {
  const router = useRouter();

  return (
    <div className="min-h-dvh bg-[#FCFAF7] text-[#1E1824] font-sans flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {/* Top Brand Header */}
      <header className="mx-auto w-full max-w-5xl flex items-start justify-between gap-4">
        <div>
          <Date2Logo height={34} variant="gallery" />
          <p className="mt-1.5 text-[13px] font-normal text-[#6E6570]">
            Date Smart • Connect Meaningfully
          </p>
        </div>

        <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FFF3EB] border border-[#FAD6BF] text-[12px] font-semibold text-[#F4693E]">
          Date²
        </span>
      </header>

      {/* Main Responsive Content */}
      <main className="mx-auto w-full max-w-5xl my-6 lg:my-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
        {/* Top Stickers (1 & 2) */}
        <div className="lg:col-span-6 space-y-5 order-1">
          {/* Sticker Row 1 */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#F58EE5] text-white text-[13px] sm:text-[14px] font-semibold shadow-sm -rotate-2">
                safety is our top priority
              </span>
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-[#F7C927] text-[#E65C1C] flex items-center justify-center shadow-sm shrink-0"
              >
                <Heart className="w-5 h-5 fill-current" />
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-[#FCE3F2] text-[#E83E8C] flex items-center justify-center shrink-0"
              >
                <Search className="w-5 h-5" />
              </span>
              <span className="flex-1 text-center px-5 py-3 rounded-full bg-[#165CE0] text-white text-[14px] font-semibold shadow-sm rotate-[1deg]">
                find a match by compatibility
              </span>
            </div>
          </div>

          {/* Mobile/Tablet Headline between Sticker Groups (matches reference image) */}
          <div className="space-y-2.5 py-2 lg:hidden">
            <h1 className="text-[32px] sm:text-[36px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[#1E1824]">
              Meet someone who gets you.
            </h1>
            <p className="text-[15px] leading-[1.55] text-[#6E6570] max-w-md">
              Real connections. Memorable dates. Safe companionship. All on your terms.
            </p>
          </div>

          {/* Sticker Row 2 */}
          <div className="space-y-3.5 pt-1">
            <div className="flex items-center justify-end gap-3">
              <span className="inline-flex items-center px-5 py-2.5 rounded-full bg-[#FA6D3B] text-white text-[13px] sm:text-[14px] font-semibold shadow-sm -rotate-1">
                connect with genuine comfort
              </span>
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-[#FDE1C3] text-[#FA6D3B] flex items-center justify-center shrink-0"
              >
                <Puzzle className="w-5 h-5 fill-current" />
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-[#165CE0] text-white flex items-center justify-center shrink-0"
              >
                <Link2 className="w-5 h-5" />
              </span>
              <span className="flex-1 text-center px-5 py-3 rounded-full bg-[#FAD6EE] text-[#D42688] text-[13px] sm:text-[14px] font-semibold">
                and make inspiring new connections
              </span>
            </div>
          </div>

          {/* 3 Trust Pillars Card */}
          <div className="rounded-[22px] bg-white border border-[#E5E0E5] p-4 sm:p-5 grid grid-cols-3 divide-x divide-[#EFEBF5] shadow-sm">
            {TRUST_PILLARS.map(({ label, icon: Icon, bgClass }) => (
              <div
                key={label}
                className="flex flex-col items-center text-center px-2 gap-2"
              >
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center ${bgClass}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="text-[12px] font-semibold text-[#1E1824] leading-tight">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right / Bottom: Desktop Hero Headline & CTAs */}
        <div className="lg:col-span-6 space-y-6 order-2">
          <div className="hidden lg:block space-y-3">
            <h1 className="text-[42px] font-extrabold tracking-[-0.025em] leading-[1.1] text-[#1E1824]">
              Meet someone who gets you.
            </h1>
            <p className="text-[16px] leading-[1.55] text-[#6E6570] max-w-md">
              Real connections. Memorable dates. Safe companionship. All on your terms.
            </p>
          </div>

          <div className="space-y-4 pt-2 max-w-md">
            <p className="text-[12px] text-[#6E6570]">
              By continuing, you accept our{" "}
              <Link href="/register" className="underline hover:text-[#1E1824]">
                Terms of Service &amp; Affirming Guidelines
              </Link>
              .
            </p>

            <Link
              href="/register"
              className="min-h-[54px] w-full rounded-full bg-[#18161B] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2.5 px-6 hover:bg-[#2B2730] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>Create Your Account</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                signInWithDemoAccount();
                router.push("/home");
              }}
              className="min-h-[48px] w-full cursor-pointer rounded-full border border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134] text-[14px] font-semibold inline-flex items-center justify-center px-6 hover:bg-[#D6EEF8] transition-colors"
            >
              Continue with demo account
            </button>

            <p className="text-center text-[14px] text-[#6E6570]">
              Already a member?{" "}
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center font-semibold text-[#FA6D3B] hover:underline ml-1"
              >
                Log In
              </Link>
            </p>
          </div>
        </div>
      </main>

      <div className="h-2" />
    </div>
  );
}
