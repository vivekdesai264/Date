"use client";

import React from "react";
import Link from "next/link";

export function HeroMeadowLanding() {
  return (
    <div
      data-client-theme=""
      className="relative min-h-[100dvh] w-full overflow-hidden bg-[var(--landing-sky)] text-[var(--ink)] select-none"
    >
      {/* Full-Bleed Sunlit Outdoor Meadow Photograph */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-meadow.jpg"
        alt="Couple running joyfully across green hills under a bright sky"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-center"
      />

      {/* Left-Side White-to-Lime Glow Fade (Desktop & Tablet) */}
      <div
        aria-hidden="true"
        style={{
          background: "var(--landing-fade-desktop)",
        }}
        className="pointer-events-none absolute inset-0 hidden sm:block"
      />

      {/* Responsive Mobile Top-to-Left Glow Fade */}
      <div
        aria-hidden="true"
        style={{
          background: "var(--landing-fade-mobile)",
        }}
        className="pointer-events-none absolute inset-0 sm:hidden"
      />

      {/* Reversible Bottom-Right Corner Watermark Softener */}
      <div
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 66% 66% at 62% 58%, color-mix(in srgb, var(--lime) 72%, var(--ink) 18%) 0%, color-mix(in srgb, var(--lime-soft) 55%, transparent) 48%, transparent 76%)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          maskImage:
            "radial-gradient(ellipse 66% 66% at 62% 58%, black 28%, transparent 75%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 66% 66% at 62% 58%, black 28%, transparent 75%)",
        }}
        className="pointer-events-none absolute bottom-0 right-0 h-[28%] min-h-[160px] max-h-[260px] w-[30%] min-w-[200px] max-w-[380px]"
      />

      {/* Left-Aligned Hero Content Stack */}
      <main className="relative z-10 flex min-h-screen w-full items-center">
        <div className="flex w-full max-w-xl flex-col items-start py-12 pl-8 pr-6 text-left md:pl-16 lg:pl-24">
          {/* Bold Black date² Script Logo */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/date2-script-logo.png"
            alt="date²"
            className="mb-6 h-16 w-auto object-contain select-none md:h-20"
          />

          {/* 2x2 Rounded Pill/Card Tagline Grid */}
          <h1 aria-label="Talk to real souls!" className="inline-block">
            <div className="inline-grid grid-cols-[auto_auto] gap-2">
              <span
                style={{
                  background: "var(--landing-tile-hero-gradient)",
                }}
                className="flex items-center justify-center rounded-xl px-4 py-1.5 text-[28px] font-medium leading-[1.15] tracking-tight text-black shadow-sm sm:px-6 sm:py-2 sm:text-[38px]"
              >
                Talk to
              </span>

              <span className="flex items-center justify-center rounded-xl bg-white px-4 py-1.5 text-[28px] font-medium leading-[1.15] tracking-tight text-black shadow-sm sm:px-6 sm:py-2 sm:text-[38px]">
                real
              </span>

              <span className="flex items-center justify-center rounded-xl bg-[var(--landing-tile-hero-blue)] px-4 py-1.5 text-[28px] font-medium leading-[1.15] tracking-tight text-white shadow-sm sm:px-6 sm:py-2 sm:text-[38px]">
                souls!
              </span>

              <span
                aria-hidden="true"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--landing-tile-hero-pink)] px-4 py-1.5 text-[26px] leading-[1.15] shadow-sm sm:px-6 sm:py-2 sm:text-[36px]"
              >
                <span>💌</span>
                <span>🫶</span>
              </span>
            </div>
          </h1>

          {/* Primary CTA Button */}
          <Link
            href="/register"
            className="mt-6 inline-flex min-h-[52px] items-center justify-center rounded-[12px] bg-[var(--lime)] px-8 py-3.5 text-lg font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            Get started
          </Link>

          {/* Secondary Login Link */}
          <p className="mt-3 text-base text-[var(--ink)]/85">
            Already a user?{" "}
            <Link
              href="/login"
              className="font-bold text-[var(--ink)] underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>

          <a
            href="#get-app"
            className="mt-2 inline-block text-sm font-medium text-[var(--ink)]/85 underline underline-offset-4 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            Get app
          </a>
        </div>
      </main>
    </div>
  );
}
