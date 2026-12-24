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

      {/* Reversible Pure-CSS Bottom-Right Watermark Grass Blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size] [--hero-pos-x:0.72] md:[--hero-pos-x:0.5]"
      >
        <div
          style={{
            width: "max(100cqw, calc(100cqh * 1024 / 571))",
            height: "max(100cqh, calc(100cqw * 571 / 1024))",
            left: "calc((100cqw - max(100cqw, calc(100cqh * 1024 / 571))) * var(--hero-pos-x))",
            top: "calc((100cqh - max(100cqh, calc(100cqw * 571 / 1024))) * 0.5)",
          }}
          className="absolute"
        >
          <div
            style={{
              left: "88.6%",
              top: "79.4%",
              width: "5.6%",
              height: "9.6%",
              backgroundImage: "url('/images/hero-meadow.jpg')",
              backgroundRepeat: "no-repeat",
              backgroundSize: "1785.714% 1041.667%",
              backgroundPosition: "88.14% 88.14%",
              maskImage:
                "radial-gradient(closest-side, black 46%, rgba(0, 0, 0, 0.65) 72%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(closest-side, black 46%, rgba(0, 0, 0, 0.65) 72%, transparent 100%)",
            }}
            className="absolute"
          />
        </div>
      </div>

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
