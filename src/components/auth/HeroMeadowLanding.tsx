"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Date2InfoModal, type InfoModalKey } from "./Date2InfoModal";

function Date2ScriptWordmark({
  size = "hero",
}: {
  size?: "nav" | "hero";
}) {
  const dimensions =
    size === "nav"
      ? "h-7 w-auto sm:h-8"
      : "h-[60px] w-auto sm:h-[82px]";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/date2-script-logo.png"
      alt="date²"
      className={`${dimensions} object-contain select-none`}
    />
  );
}

export function HeroMeadowLanding() {
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[var(--landing-sky)] text-neutral-950 select-none">
      {/* Full-Bleed Sunlit Outdoor Meadow Photograph */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/hero-meadow.jpg"
        alt="Couple running joyfully through a sunlit green meadow under a bright morning sky"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Subtle light sky/grass contrast mist without darkening the sunny atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/15 via-transparent to-black/10"
      />

      {/* Top Navigation Bar */}
      <header className="absolute top-0 left-0 right-0 z-20 flex w-full items-center justify-between gap-3 border-b border-[var(--line)] bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-8 sm:py-4 lg:px-12">
        <Link
          href="/"
          aria-label="date² home"
          className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
        >
          <Date2ScriptWordmark size="nav" />
        </Link>

        <nav
          aria-label="Top navigation"
          className="flex shrink-0 items-center gap-3 font-sans text-xs font-medium text-[var(--ink)] sm:gap-7 sm:text-sm lg:gap-8"
        >
          <button
            type="button"
            onClick={() => setActiveModal("about")}
            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 transition-opacity hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("features")}
            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 transition-opacity hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("help")}
            className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 transition-opacity hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            Help
          </button>
          <Link
            href="/login"
            className="inline-flex min-h-[38px] items-center justify-center whitespace-nowrap rounded-full border border-[var(--ink)] bg-transparent px-4 py-1.5 font-sans text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--white)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:px-5 sm:text-sm"
          >
            Login
          </Link>
        </nav>
      </header>

      {/* Center Hero Stack (anchored cleanly in the bright sky area) */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-start px-4 pt-[max(5.75rem,13dvh)] text-center sm:pt-[max(6.25rem,14dvh)]">
        <div className="mb-2.5 sm:mb-3">
          <Date2ScriptWordmark size="hero" />
        </div>

        {/* 2x2 Colorful Pill-Tile Tagline Grid */}
        <h1 aria-label="Talk to real souls!" className="inline-block">
          <div className="inline-grid grid-cols-[auto_auto] gap-1.5">
            {/* Row 1 Left: Orange -> Lime horizontal gradient */}
            <span
              style={{
                background: "var(--landing-tile-gradient)",
              }}
              className="flex items-center justify-center rounded-xl px-4 py-1.5 text-[24px] font-bold leading-[1.15] tracking-tight text-neutral-950 shadow-sm sm:px-6 sm:py-2 sm:text-[36px]"
            >
              Talk to
            </span>

            {/* Row 1 Right: Crisp off-white tile */}
            <span className="flex items-center justify-center rounded-xl bg-[var(--landing-tile-offwhite)] px-4 py-1.5 text-[24px] font-medium leading-[1.15] tracking-tight text-neutral-950 shadow-sm sm:px-6 sm:py-2 sm:text-[36px]">
              real
            </span>

            {/* Row 2 Left: Vibrant royal blue tile */}
            <span className="flex items-center justify-center rounded-xl bg-[var(--landing-tile-blue)] px-4 py-1.5 text-[24px] font-bold leading-[1.15] tracking-tight text-white shadow-sm sm:px-6 sm:py-2 sm:text-[36px]">
              souls!
            </span>

            {/* Row 2 Right: Hot pink tile with love-letter & heart-hands */}
            <span
              aria-hidden="true"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[var(--landing-tile-pink)] px-4 py-1.5 text-[24px] leading-[1.15] shadow-sm sm:px-6 sm:py-2 sm:text-[34px]"
            >
              <span>💌</span>
              <span>🫶</span>
            </span>
          </div>
        </h1>
      </main>

      {/* Bottom CTA Stack */}
      <footer className="absolute bottom-6 left-0 right-0 z-20 flex flex-col items-center gap-3 px-4 sm:bottom-8">
        <Link
          href="/register"
          className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-full bg-white px-9 py-3.5 text-base font-semibold text-neutral-950 shadow-lg transition hover:scale-[1.02] active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/80 sm:text-lg"
        >
          <span>Get started</span>
          <span aria-hidden="true">→</span>
        </Link>

        <p
          className="text-xs font-medium text-neutral-950 sm:text-sm"
          style={{ textShadow: "var(--landing-text-shadow)" }}
        >
          Already a user?{" "}
          <Link
            href="/login"
            className="font-semibold underline underline-offset-2 transition hover:opacity-75"
          >
            Login
          </Link>
        </p>
      </footer>

      {/* Lightweight About / Features / Help Modal */}
      <Date2InfoModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
