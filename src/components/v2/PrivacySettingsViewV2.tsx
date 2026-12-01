"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, EyeOff, PauseCircle, ShieldCheck, Video } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  readBlockedUsersV2,
  readDiscoveryPausedV2,
  readIncognitoShieldV2,
  unblockUserV2,
  writeDiscoveryPausedV2,
  writeIncognitoShieldV2,
  type BlockedUserV2,
} from "@/lib/v2/date2V2State";

export function PrivacySettingsViewV2() {
  const router = useRouter();
  const [paused, setPaused] = useState(false);
  const [incognito, setIncognito] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserV2[]>([]);

  useEffect(() => {
    setPaused(readDiscoveryPausedV2());
    setIncognito(readIncognitoShieldV2());
    setBlockedUsers(readBlockedUsersV2());
  }, []);

  const handlePauseDiscovery = () => {
    writeDiscoveryPausedV2(true);
    setPaused(true);
    router.push("/profile");
  };

  const handleKeepDiscoveryOn = () => {
    writeDiscoveryPausedV2(false);
    setPaused(false);
    router.push("/profile");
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
          <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E8F4F8] text-[#1C2134]">
                  <EyeOff className="h-5 w-5 text-[#2ED8C8]" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-[#1C2134]">
                    Incognito Shield
                  </h2>
                  <p className="mt-1 text-sm text-[#505A78]">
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
                className={`min-h-[48px] rounded-[14px] px-4 text-xs font-semibold transition-colors ${
                  incognito
                    ? "bg-[#1C2134] text-white"
                    : "border border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134]"
                }`}
              >
                {incognito ? "Shield On" : "Enable Shield"}
              </button>
            </div>
          </section>

          {/* Pause Discovery */}
          <section className="rounded-[24px] border border-[#1C2134] bg-[#C6A0FF]/25 p-6">
            <div className="flex items-start gap-3">
              <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#1C2134]" />
              <div>
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  Pause discovery
                </h2>
                <ul className="mt-2.5 space-y-1.5 text-sm text-[#505A78]">
                  <li>• New people won’t see your profile</li>
                  <li>• You can still chat with existing matches</li>
                  <li>• Current status: <strong className="text-[#1C2134]">{paused ? "Paused" : "Active"}</strong></li>
                </ul>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handlePauseDiscovery}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-5 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
              >
                Pause discovery
              </button>

              <button
                type="button"
                onClick={handleKeepDiscoveryOn}
                className="v2-btn-secondary w-full"
              >
                Keep discovery on
              </button>
            </div>
          </section>

          {/* Blocklist */}
          <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-6">
            <div className="flex items-center gap-2.5">
              <Ban className="h-5 w-5 text-[#EE78A4]" />
              <h2 className="text-lg font-semibold text-[#1C2134]">
                Blocked profiles ({blockedUsers.length})
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#505A78]">
              Blocked profiles cannot view your card, send messages, or invite
              you to video calls.
            </p>

            {blockedUsers.length === 0 ? (
              <div className="mt-4 rounded-[16px] bg-[#F6F6F3] p-4 text-sm text-[#505A78]">
                No blocked profiles right now.
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {blockedUsers.map((person) => (
                  <li
                    key={person.id}
                    className="flex items-center justify-between gap-3 rounded-[16px] border border-[#E8F4F8] bg-[#FBFBFB] px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#1C2134]">
                        {person.name}
                      </p>
                      <p className="text-xs text-[#6B6D80]">
                        Blocked {new Date(person.blockedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblock(person.id)}
                      className="min-h-[48px] rounded-[12px] border border-[#B8DDF0] bg-white px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Biometric & Video Safety Disclosures */}
          <section className="rounded-[24px] border border-[#B8DDF0] bg-[#E8F4F8] p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[#2ED8C8]" />
              <h2 className="text-lg font-semibold text-[#1C2134]">
                Biometric &amp; Video Safety Disclosures
              </h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[16px] bg-white p-4">
                <p className="text-sm font-semibold text-[#1C2134]">
                  Biometric Liveness Privacy
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
                  Face scan frames are processed strictly for liveness and
                  identity matching, encrypted at rest, and never shared with
                  other members.
                </p>
              </div>
              <div className="rounded-[16px] bg-white p-4">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-[#1C2134]">
                  <Video className="h-4 w-4 text-[#2ED8C8]" />
                  <span>Mutual Video Consent</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
                  Video calls require mutual opt-in before cameras activate. You
                  can end, mute, or report a concern at any moment.
                </p>
              </div>
            </div>
          </section>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
