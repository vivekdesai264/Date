"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarHeart,
  EyeOff,
  HelpCircle,
  HeartHandshake,
  Mic,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

type InfoModalKey = "about" | "features" | "help" | null;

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

const MODAL_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: readonly { title: string; body: string; icon: "shield" | "heart" | "planner" | "mic" | "vanish" | "help" }[];
  }
> = {
  about: {
    eyebrow: "ABOUT DATE²",
    title: "Real souls, real sunlight, zero bots.",
    subtitle:
      "Date² is built for mindful IRL romance and verified companionship — starting with identity certainty before the first hello.",
    items: [
      {
        icon: "shield",
        title: "Real-Soul Verification",
        body: "Every member completes a live face scan and government ID verification before joining discovery, keeping bots and catfishing out.",
      },
      {
        icon: "heart",
        title: "Made for Real-World Meetups",
        body: "Instead of endless small talk, Date² nudges matches toward safe cafes, park walks, museum dates, and vetted partner venues.",
      },
    ],
  },
  features: {
    eyebrow: "CORE FEATURES",
    title: "Designed to turn matches into real dates.",
    subtitle:
      "Tools built around trust, warmth, and effortless first-date planning.",
    items: [
      {
        icon: "shield",
        title: "Verified Profiles",
        body: "Biometric liveness + DigiLocker / official ID badges on every profile you swipe.",
      },
      {
        icon: "planner",
        title: "AI Date Planner",
        body: "Generate curated multi-stop local itineraries with budget bands, dietary tags, and stop voting.",
      },
      {
        icon: "mic",
        title: "Voice Bios & Icebreakers",
        body: "Hear someone's real voice and break the ice with quick two-player compatibility games.",
      },
      {
        icon: "vanish",
        title: "Scoped Vanish Chat",
        body: "Switch any individual thread to ephemeral disappearing messages while keeping your app safe and calm.",
      },
    ],
  },
  help: {
    eyebrow: "HELP & SUPPORT",
    title: "Frequently Asked Questions",
    subtitle:
      "Quick answers about signing up, verification, and safety on Date².",
    items: [
      {
        icon: "shield",
        title: "How does verification work?",
        body: "After creating your account with email OTP verification, you will complete a quick live face check followed by DigiLocker or Government ID OCR.",
      },
      {
        icon: "help",
        title: "Need help accessing your account?",
        body: "Tap Login in the top bar or below Get Started, or reset your credentials via Forgot Password. You can reach Trust & Safety at support@date2.app.",
      },
    ],
  },
};

function ModalIcon({
  name,
}: {
  name: "shield" | "heart" | "planner" | "mic" | "vanish" | "help";
}) {
  const cls = "h-5 w-5 text-[var(--ink)] shrink-0";
  switch (name) {
    case "shield":
      return <ShieldCheck className={cls} />;
    case "heart":
      return <HeartHandshake className={cls} />;
    case "planner":
      return <CalendarHeart className={cls} />;
    case "mic":
      return <Mic className={cls} />;
    case "vanish":
      return <EyeOff className={cls} />;
    case "help":
      return <HelpCircle className={cls} />;
  }
}

export function HeroMeadowLanding() {
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  useEffect(() => {
    if (!activeModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveModal(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeModal]);

  const modalData = activeModal ? MODAL_CONTENT[activeModal] : null;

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
      <header className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-5 sm:px-8 sm:py-6">
        <Link
          href="/"
          aria-label="date² home"
          className="inline-flex min-h-[44px] items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900"
        >
          <Date2ScriptWordmark size="nav" />
        </Link>

        <nav
          aria-label="Top navigation"
          className="flex items-center gap-3.5 text-xs font-medium text-neutral-900 sm:gap-7 sm:text-sm"
        >
          <button
            type="button"
            onClick={() => setActiveModal("about")}
            className="min-h-[40px] cursor-pointer px-1 transition hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-lg"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("features")}
            className="min-h-[40px] cursor-pointer px-1 transition hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-lg"
          >
            Features
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("help")}
            className="min-h-[40px] cursor-pointer px-1 transition hover:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 rounded-lg"
          >
            Help
          </button>
          <Link
            href="/login"
            className="inline-flex min-h-[38px] items-center justify-center rounded-full border border-neutral-900 px-4 py-1.5 text-xs font-medium text-neutral-900 transition hover:bg-neutral-900 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 sm:px-5 sm:text-sm"
          >
            Login
          </Link>
        </nav>
      </header>

      {/* Center Hero Stack (anchored cleanly in the bright sky area) */}
      <main className="relative z-10 flex h-full w-full flex-col items-center justify-start px-4 pt-[13dvh] text-center sm:pt-[14dvh]">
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
      {modalData && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalData.title}
          onClick={() => setActiveModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg space-y-5 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 text-[var(--ink)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--magenta)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--white)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{modalData.eyebrow}</span>
                </p>
                <h2 className="mt-2 text-xl font-bold text-[var(--ink)] sm:text-2xl">
                  {modalData.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {modalData.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Close modal"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {modalData.items.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--sage)]">
                    <ModalIcon name={item.icon} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="min-h-[44px] rounded-full border border-[var(--line)] bg-[var(--white)] px-5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
              >
                Close
              </button>
              <Link
                href="/register"
                className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--lime)] px-5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
              >
                Get started →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
