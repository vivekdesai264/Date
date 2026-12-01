"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Heart,
  Link2,
  Puzzle,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Date2Logo } from "./Date2Logo";

const TRUST_PILLARS = [
  {
    title: "100% Verified",
    icon: CheckCircle2,
    bgClass: "bg-[#E8F4F8]",
    iconClass: "text-[#2ED8C8]",
  },
  {
    title: "Affirming Spaces",
    icon: Heart,
    bgClass: "bg-[#EE78A4]/15",
    iconClass: "text-[#EE78A4]",
  },
  {
    title: "Safety Escrow",
    icon: ShieldCheck,
    bgClass: "bg-[#D6EEF8]",
    iconClass: "text-[#1C2134]",
  },
] as const;

export function WelcomeScreen() {
  return (
    <div className="min-h-[100dvh] bg-[#FBFBFB] px-6 py-8 text-[#1C2134] lg:px-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col">
        {/* Top Brand Header (matches Home logo colors: #1C2134 Ink + #2ED8C8 Teal) */}
        <header className="flex items-start justify-between gap-4">
          <div>
            <Date2Logo height={30} />
            <p className="mt-1.5 text-xs font-medium tracking-wide text-[#505A78]">
              Date Smart • Connect Meaningfully
            </p>
          </div>
          <span className="rounded-full border border-[#F8A46A]/40 bg-[#F8A46A]/15 px-3.5 py-1 text-xs font-bold text-[#1C2134]">
            Date²
          </span>
        </header>

        {/* Floating Glanceable Pills — Top */}
        <div className="mt-8 space-y-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex -rotate-2 items-center rounded-full bg-[#C6A0FF] px-5 py-2.5 text-xs font-bold text-[#1C2134] shadow-sm sm:text-sm">
              safety is our top priority
            </span>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F8A46A]/30 text-[#1C2134]"
            >
              <Heart className="h-5 w-5 fill-[#EE78A4] text-[#EE78A4]" />
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EE78A4]/15 text-[#EE78A4]"
            >
              <Search className="h-5 w-5" />
            </span>
            <span className="inline-flex flex-1 rotate-1 items-center justify-center rounded-full bg-[#1C2134] px-5 py-3 text-xs font-bold text-white shadow-sm sm:text-sm">
              find a match by compatibility
            </span>
          </div>
        </div>

        {/* Hero Headline & Copy */}
        <section className="mt-8">
          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#1C2134] sm:text-[44px]">
            Meet someone who gets you.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#505A78] sm:text-base">
            Real connections. Memorable dates. Safe companionship. All on your
            terms.
          </p>
        </section>

        {/* Floating Glanceable Pills — Bottom */}
        <div className="mt-7 space-y-3.5">
          <div className="flex items-center justify-end gap-3">
            <span className="inline-flex -rotate-1 items-center rounded-full bg-[#F8A46A] px-5 py-2.5 text-xs font-bold text-[#1C2134] shadow-sm sm:text-sm">
              connect with genuine comfort
            </span>
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F8A46A]/25 text-[#1C2134]"
            >
              <Puzzle className="h-5 w-5 text-[#F8A46A]" />
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2ED8C8]/20 text-[#1C2134]"
            >
              <Link2 className="h-5 w-5 text-[#2ED8C8]" />
            </span>
            <span className="inline-flex flex-1 items-center rounded-full bg-[#EE78A4]/20 px-5 py-3 text-xs font-bold text-[#1C2134] sm:text-sm">
              and make inspiring new connections
            </span>
          </div>
        </div>

        {/* 3 Trust Pillars */}
        <div className="mt-8 grid grid-cols-3 gap-3 rounded-[20px] border border-[#B8DDF0]/70 bg-white p-5 shadow-sm">
          {TRUST_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex flex-col items-center gap-2 text-center"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full ${pillar.bgClass}`}
                >
                  <Icon className={`h-5 w-5 ${pillar.iconClass}`} />
                </span>
                <span className="text-xs font-semibold text-[#1C2134]">
                  {pillar.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Terms & Primary CTAs */}
        <div className="mt-8 space-y-3.5">
          <p className="text-center text-xs text-[#6B6D80]">
            By continuing, you accept our Terms of Service &amp; Affirming
            Guidelines.
          </p>

          <Link
            href="/register"
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#1C2134] px-6 text-[15px] font-bold text-white shadow-sm transition-colors hover:bg-[#2A304A] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
          >
            <span>→ Create Your Account</span>
          </Link>

          <p className="pt-1 text-center text-sm text-[#505A78]">
            Already a member?{" "}
            <Link
              href="/login"
              className="inline-flex min-h-[48px] items-center font-bold text-[#1C2134] underline decoration-[#2ED8C8] decoration-2 underline-offset-4 hover:text-[#505A78]"
            >
              Log In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
