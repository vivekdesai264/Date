"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft, Cpu, Shield } from "lucide-react";
import type { AppSettingsState } from "@/lib/app/coreAppData";

interface SettingsViewProps {
  settings: AppSettingsState;
  onToggle: (key: keyof AppSettingsState) => void;
  onLogout: () => void;
}

export function SettingsView({
  settings,
  onToggle,
  onLogout,
}: SettingsViewProps) {
  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="Back to Profile"
          className="w-11 h-11 rounded-full bg-white border border-[#E5E0E5] text-[#302436] flex items-center justify-center hover:bg-[#EFEBF5]"
        >
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <h1 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.02em] text-[#302436]">
          Privacy &amp; Shields
        </h1>
      </div>

      {/* Incognito Privacy Shield (Frame 31) */}
      <section className="rounded-[20px] bg-white border border-[#E5E0E5] p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#302436]" />
            <span className="text-[16px] font-bold text-[#302436]">
              Incognito Privacy Shield
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.incognitoMode}
            onClick={() => onToggle("incognitoMode")}
            className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
              settings.incognitoMode ? "bg-[#165CE0]" : "bg-[#E5E0E5]"
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
                settings.incognitoMode ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
        <p className="text-[13px] leading-[1.55] text-[#6E6570]">
          When Incognito Shield is active, your profile is hidden from the public discovery pool and only visible to accounts that you explicitly like. Backend discovery isolation is active.
        </p>
      </section>

      {/* Volatile Biometric Memory Guarantee (Frame 31) */}
      <section className="rounded-[20px] bg-white border border-[#89D4E3] p-5 space-y-2.5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-5 h-5 text-[#302436]" />
          <h2 className="text-[16px] font-bold text-[#302436]">
            Volatile Biometric Memory Guarantee
          </h2>
        </div>
        <ul className="space-y-1.5 text-[13px] leading-[1.5] text-[#6E6570] list-disc pl-5">
          <li>Biometric camera frames are processed strictly in volatile RAM.</li>
          <li>Never permanently stored on disk or uploaded to persistent cloud object storage.</li>
          <li>Image EXIF and device metadata are stripped before any transmission.</li>
          <li>Image buffers are immediately wiped and zeroed out upon verification response.</li>
        </ul>
      </section>

      {/* Real-Time Video Stream Safety (Frame 31) */}
      <section className="rounded-[20px] bg-white border border-[#E5E0E5] p-5 space-y-2">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
          REAL-TIME VIDEO STREAM SAFETY
        </h2>
        <p className="text-[13px] leading-[1.55] text-[#6E6570]">
          Date² runs on-device TensorFlow Lite NSFW classification every 2 seconds during active video calls. Connections with detected violations are terminated instantly to safeguard all members.
        </p>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="w-full min-h-[52px] rounded-[18px] bg-[#EFEBF5] text-[#165CE0] text-[15px] font-semibold hover:bg-[#E4DDF0] transition-colors cursor-pointer"
      >
        Log out
      </button>
    </div>
  );
}
