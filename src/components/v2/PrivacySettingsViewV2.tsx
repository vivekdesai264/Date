"use client";

import React, { useEffect, useState } from "react";
import { Ban, CheckCircle2, EyeOff, PauseCircle, ShieldCheck, Video } from "lucide-react";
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
  const { isDiscoveryPaused, pauseDiscovery, resumeDiscovery } =
    useDiscoveryStatus();
  const [incognito, setIncognito] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserV2[]>([]);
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
  };

  const handleUnblock = (id: string) => {
    setBlockedUsers(unblockUserV2(id));
  };

  // Page 60: Privacy & Shields
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        eyebrow="PRIVACY & SHIELDS"
        title="Your safety controls."
        subtitle="Manage Incognito Shield, discovery visibility, blocklist, and safety disclosures."
        backHref="/profile"
      >
        <div className="mx-auto max-w-2xl space-y-6">
          {/* Incognito Shield */}
          <section className="rounded-[24px] border border-[var(--line)] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--sage)] text-[var(--ink)]">
                  <EyeOff className="h-5 w-5 text-[var(--blue)]" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-[var(--ink)]">
                    Incognito Shield
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Browse profiles privately. Only people you like or message
                    can see your card.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={incognito}
                onClick={handleToggleIncognito}
                className={`min-h-[48px] rounded-full px-4 text-xs font-semibold transition-colors ${
                  incognito
                    ? "bg-[var(--ink)] text-[var(--white)]"
                    : "border border-[var(--line)] bg-[var(--line)] text-[var(--ink)]"
                }`}
              >
                {incognito ? "Shield On" : "Enable Shield"}
              </button>
            </div>
          </section>

          {/* Pause Discovery */}
          <section className="rounded-[20px] border border-[var(--line)] bg-[var(--sage)] p-6">
            <div className="flex items-start gap-3">
              <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink)]" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-[var(--ink)]">
                    Pause discovery
                  </h2>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                      isDiscoveryPaused
                        ? "bg-[var(--ink)] text-[var(--lime)]"
                        : "bg-[var(--lime-soft)] text-[var(--ink)]"
                    }`}
                  >
                    {isDiscoveryPaused ? "Paused" : "Active"}
                  </span>
                </div>
                <ul className="mt-2.5 space-y-1.5 text-sm text-[var(--muted)]">
                  <li>• New people won’t see your profile</li>
                  <li>• You can still chat with existing matches</li>
                  <li>
                    • Current status:{" "}
                    <strong className="text-[var(--ink)]">
                      {isDiscoveryPaused ? "Paused" : "Active"}
                    </strong>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={isDiscoveryPaused}
                onClick={handlePauseDiscovery}
                className={`flex min-h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold transition-colors ${
                  isDiscoveryPaused
                    ? "border-2 border-[var(--ink)] bg-[var(--ink)] text-[var(--lime)]"
                    : "border border-[var(--line)] bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                }`}
              >
                Pause discovery
              </button>

              <button
                type="button"
                aria-pressed={!isDiscoveryPaused}
                onClick={handleKeepDiscoveryOn}
                className={`flex min-h-[48px] w-full items-center justify-center rounded-[12px] px-5 text-sm font-semibold transition-colors ${
                  !isDiscoveryPaused
                    ? "border-2 border-[var(--ink)] bg-[var(--white)] text-[var(--ink)]"
                    : "border border-[var(--line)] bg-[var(--white)] text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                }`}
              >
                Keep discovery on
              </button>
            </div>
          </section>

          {/* Blocklist */}
          <section className="rounded-[24px] border border-[var(--line)] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Ban className="h-5 w-5 text-[var(--magenta)]" />
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                Blocked profiles ({blockedUsers.length})
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Blocked profiles cannot view your card, send messages, or invite
              you to video calls.
            </p>

            {blockedUsers.length === 0 ? (
              <div className="mt-4 rounded-[16px] bg-[var(--sage)] p-4 text-sm text-[var(--muted)]">
                No blocked profiles right now.
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {blockedUsers.map((person) => (
                  <li
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--sage)] bg-[var(--white)] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {person.name}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        Blocked {new Date(person.blockedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(person.id)}
                      className="min-h-[48px] rounded-[12px] border border-[var(--line)] bg-white px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Biometric & Video Safety Disclosures */}
          <section className="rounded-[24px] border border-[var(--line)] bg-[var(--sage)] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[var(--blue)]" />
              <h2 className="text-lg font-semibold text-[var(--ink)]">
                Biometric &amp; Video Safety Disclosures
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[16px] bg-white p-4">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Biometric Liveness Privacy
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Face scan frames are processed strictly for liveness and
                  identity matching, encrypted at rest, and never shared with
                  other members.
                </p>
              </div>
              <div className="rounded-[16px] bg-white p-4">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]">
                  <Video className="h-4 w-4 text-[var(--blue)]" />
                  <span>Mutual Video Consent</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  Video calls require mutual opt-in before cameras activate. You
                  can end, mute, or report a concern at any moment.
                </p>
              </div>
            </div>
          </section>
        </div>

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-[14px] border border-[var(--ink)] bg-[var(--ink)] px-4 py-3 text-xs font-semibold text-[var(--white)] shadow-lg lg:bottom-6"
          >
            <CheckCircle2 className="h-4 w-4 text-[var(--lime)]" />
            <span>{toastMessage}</span>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
