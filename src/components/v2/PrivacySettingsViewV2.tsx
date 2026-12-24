"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CheckCircle2,
  ChevronRight,
  EyeOff,
  HelpCircle,
  PauseCircle,
  ShieldCheck,
  SlidersHorizontal,
  Video,
} from "lucide-react";
import { HelpSafetyDialog } from "@/components/auth/ProfileAccountMenu";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import {
  readBlockedUsersV2,
  readIncognitoShieldV2,
  unblockUserV2,
  writeIncognitoShieldV2,
  type BlockedUserV2,
} from "@/lib/v2/date2V2State";

export function PrivacySettingsViewV2() {
  const { isDiscoveryPaused, hydrated, pauseDiscovery, resumeDiscovery } =
    useDiscoveryStatus();
  const [incognito, setIncognito] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserV2[]>([]);
  const [blockedOpen, setBlockedOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setIncognito(readIncognitoShieldV2());
    setBlockedUsers(readBlockedUsersV2());
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  const handlePauseDiscovery = () => {
    pauseDiscovery();
    showToast("Discovery paused");
  };

  const handleKeepDiscoveryOn = () => {
    resumeDiscovery();
    showToast("Discovery is now active");
  };

  const handleToggleIncognito = () => {
    const next = !incognito;
    writeIncognitoShieldV2(next);
    setIncognito(next);
    showToast(next ? "Incognito Shield enabled" : "Incognito Shield disabled");
  };

  const handleUnblock = (id: string) => {
    setBlockedUsers(unblockUserV2(id));
    showToast("Profile unblocked");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="privacy"
        topBarTitle="Privacy"
        eyebrow="YOUR SPACE"
        title="Privacy & safety"
        subtitle="Decide how you show up and who can reach you."
      >
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Column: Profile Visibility + Your Privacy */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            {/* Profile Visibility (Pale Lime Card) */}
            <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]">
                    <PauseCircle className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--d2-pale-lime-ink)]">
                      Profile visibility
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--d2-pale-lime-muted)]">
                      {!hydrated
                        ? "Checking visibility status..."
                        : isDiscoveryPaused
                          ? "Paused — new people cannot see your card, while existing chats stay open."
                          : "People who fit your discovery preferences can see your profile."}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                    isDiscoveryPaused
                      ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                      : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                  }`}
                >
                  {isDiscoveryPaused ? "Paused" : "Visible"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={isDiscoveryPaused}
                  onClick={handlePauseDiscovery}
                  className={`flex min-h-[44px] w-full items-center justify-center rounded-[10px] px-4 text-xs font-bold transition-colors ${
                    isDiscoveryPaused
                      ? "bg-[var(--d2-ink)] text-[var(--d2-card)]"
                      : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                  }`}
                >
                  Pause discovery
                </button>

                <button
                  type="button"
                  aria-pressed={!isDiscoveryPaused}
                  onClick={handleKeepDiscoveryOn}
                  className={`flex min-h-[44px] w-full items-center justify-center rounded-[10px] border px-4 text-xs font-bold transition-colors ${
                    !isDiscoveryPaused
                      ? "border-[var(--d2-ink)] bg-[var(--d2-card)] text-[var(--d2-ink)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
                  }`}
                >
                  Keep discovery on
                </button>
              </div>
            </section>

            {/* Your Privacy Grouped Action Rows */}
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                Your privacy
              </h2>

              <div className="space-y-2.5">
                {/* Incognito Shield */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--d2-ink)]">
                        Incognito Shield
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                        Only people you like or message can see your card.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={incognito}
                    onClick={handleToggleIncognito}
                    className={`min-h-[40px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
                      incognito
                        ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                        : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)]"
                    }`}
                  >
                    {incognito ? "Shield On" : "Enable Shield"}
                  </button>
                </div>

                {/* Discovery Visibility Link */}
                <Link
                  href="/discovery-preferences"
                  className="flex min-h-[60px] items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-left transition-colors hover:bg-[var(--d2-pale-lime)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <SlidersHorizontal className="h-5 w-5 shrink-0 text-[var(--d2-ink)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--d2-ink)]">
                        Discovery visibility
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                        Control distance, age range, and who shows up in Explore.
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
                </Link>

                {/* Blocked Accounts Accordion */}
                <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]">
                  <button
                    type="button"
                    aria-expanded={blockedOpen}
                    onClick={() => setBlockedOpen((v) => !v)}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Ban className="h-5 w-5 shrink-0 text-[var(--d2-danger)]" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--d2-ink)]">
                          Blocked accounts ({blockedUsers.length})
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                          Review or unblock people you&apos;ve blocked.
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 text-[var(--d2-muted)] transition-transform ${
                        blockedOpen ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {blockedOpen && (
                    <div className="border-t border-[var(--d2-hairline)] p-4">
                      {blockedUsers.length === 0 ? (
                        <p className="text-xs text-[var(--d2-muted)]">
                          No blocked profiles right now.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {blockedUsers.map((person) => (
                            <li
                              key={person.id}
                              className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[var(--d2-ink)]">
                                  {person.name}
                                </p>
                                <p className="text-xs text-[var(--d2-muted)]">
                                  Blocked{" "}
                                  {new Date(
                                    person.blockedAt
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleUnblock(person.id)}
                                className="min-h-[38px] shrink-0 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-lime)] hover:text-[var(--d2-ink-on-lime)]"
                              >
                                Unblock
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Get Support + Biometric & Video Safety Disclosures */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                Get support
              </h2>

              <button
                type="button"
                onClick={() => setHelpOpen(true)}
                className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-left transition-colors hover:bg-[var(--d2-pale-lime)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <HelpCircle className="h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--d2-ink)]">
                      Contact support
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                      Get help with a safety concern or account issue.
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
              </button>

              <Link
                href="/profile/settings"
                className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-left transition-colors hover:bg-[var(--d2-pale-lime)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <SlidersHorizontal className="h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--d2-ink)]">
                      App settings &amp; legal pages
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                      Notifications, Help &amp; FAQs, About, Terms, Privacy Policy.
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
              </Link>
            </section>

            {/* Existing Biometric & Video Safety Disclosures */}
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[var(--d2-blue)]" />
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Safety disclosures
                </h2>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-[14px] bg-[var(--d2-muted-fill)] p-4">
                  <p className="text-sm font-semibold text-[var(--d2-ink)]">
                    Biometric Liveness Privacy
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                    In Web Preview (Demo), face scan frames remain strictly in
                    volatile browser memory during capture and are never uploaded
                    or saved to storage.
                  </p>
                </div>
                <div className="rounded-[14px] bg-[var(--d2-muted-fill)] p-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--d2-ink)]">
                    <Video className="h-4 w-4 text-[var(--d2-blue)]" />
                    <span>Mutual Video Consent</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                    Video calls require mutual opt-in before cameras activate.
                    You can end, mute, or report a concern at any moment.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>

        <HelpSafetyDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-ink)] px-4 py-3 text-xs font-semibold text-[var(--d2-card)] shadow-lg md:bottom-6"
          >
            <CheckCircle2 className="h-4 w-4 text-[var(--d2-lime)]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
