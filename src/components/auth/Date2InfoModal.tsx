"use client";

import React, { useEffect } from "react";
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

export type InfoModalKey = "about" | "features" | "help" | null;

const MODAL_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: readonly {
      title: string;
      body: string;
      icon: "shield" | "heart" | "planner" | "mic" | "vanish" | "help";
    }[];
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

export function Date2InfoModal({
  activeModal,
  onClose,
}: {
  activeModal: InfoModalKey;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!activeModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeModal, onClose]);

  const modalData = activeModal ? MODAL_CONTENT[activeModal] : null;
  if (!modalData) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={modalData.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg space-y-5 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 text-[var(--ink)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime-soft)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink)]">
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
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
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
            onClick={onClose}
            className="min-h-[44px] rounded-full border border-[var(--line)] bg-[var(--white)] px-5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
          >
            Close
          </button>
          <Link
            href="/register"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[var(--lime)] px-5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            Get started →
          </Link>
        </div>
      </div>
    </div>
  );
}
