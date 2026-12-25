"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { useV2State } from "@/hooks/useV2State";
import { authService } from "@/services/auth/authService";

export function SettingsV2Screen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const { isDiscoveryPaused } = useDiscoveryStatus();

  const togglePrivacy = (
    key: "showOnlineStatus" | "readReceipts" | "incognitoMode"
  ) => {
    updateState((prev) => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [key]: !prev.privacy[key],
      },
    }));
  };

  const handleLogout = async () => {
    await authService.logout().catch(() => {});
    router.replace("/welcome");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="PRIVACY SETTINGS"
            title="Privacy & Settings"
            subtitle="Control your visibility, receipts, and discovery status."
            onBack={() => router.push("/profile")}
          />

          <div className="space-y-[10px]">
            {/* PDF Page 60 entry point */}
            <button
              type="button"
              onClick={() => router.push("/profile/pause")}
              style={{
                backgroundColor: isDiscoveryPaused
                  ? "var(--mist)"
                  : "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Pause discovery
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {isDiscoveryPaused
                    ? "Paused — hidden from new profiles"
                    : "Active — visible in Home"}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            {(
              [
                {
                  key: "showOnlineStatus" as const,
                  title: "Show online status",
                  subtitle: "Let matches see when you’re active.",
                },
                {
                  key: "readReceipts" as const,
                  title: "Read receipts",
                  subtitle: "Show when messages have been seen.",
                },
                {
                  key: "incognitoMode" as const,
                  title: "Incognito browsing",
                  subtitle: "Only people you like can see your profile.",
                },
              ] as const
            ).map((item) => {
              const enabled = state.privacy[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => togglePrivacy(item.key)}
                  style={{
                    backgroundColor: enabled ? "var(--mist)" : "var(--white)",
                    border: "1px solid var(--sky-border)",
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--h-control)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left"
                >
                  <div className="space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {item.title}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="shrink-0 text-[0.875rem] font-semibold">
                    {enabled ? "On" : "Off"}
                  </span>
                </button>
              );
            })}
            {(
              [
                {
                  href: "/profile/edit",
                  title: "Edit Profile",
                  subtitle: "Photos, bio, prompts & interests",
                },
                {
                  href: "/profile/personal-info",
                  title: "Personal Information",
                  subtitle: "Identity, pronouns, orientation & visibility",
                },
                {
                  href: "/notifications",
                  title: "Notifications",
                  subtitle: "Matches, safety alerts & billing updates",
                },
                {
                  href: "/help",
                  title: "Help & 24/7 Safety",
                  subtitle: "Emergency helpline, FAQs & local support note",
                },
                {
                  href: "/plans",
                  title: "Subscription & Billing",
                  subtitle: "Manage plans, UPI AutoPay & billing history",
                },
                {
                  href: "/security-check/status",
                  title: "Verification Status",
                  subtitle: "Biometric face scan & Government ID checks",
                },
                {
                  href: "/about",
                  title: "About Date²",
                  subtitle: "Version 1.0.0 · Inclusive manifesto",
                },
                {
                  href: "/terms",
                  title: "Terms of Service",
                  subtitle: "User safety & platform agreements",
                },
                {
                  href: "/privacy-policy",
                  title: "Privacy Policy",
                  subtitle: "Biometric handling & data privacy",
                },
              ] as const
            ).map((navItem) => (
              <Link
                key={navItem.href}
                href={navItem.href}
                style={{
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-card)",
                  minHeight: "var(--h-control)",
                  color: "var(--ink)",
                }}
                className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
              >
                <div className="space-y-[2px]">
                  <p className="text-[1rem] font-semibold leading-[1.5rem]">
                    {navItem.title}
                  </p>
                  <p
                    className="text-[0.875rem] leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    {navItem.subtitle}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="mist" onClick={handleLogout}>
            Sign out
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
