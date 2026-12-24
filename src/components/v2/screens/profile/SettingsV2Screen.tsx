"use client";

import React from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  CreditCard,
  FileText,
  HelpCircle,
  Info,
  LogOut,
  PauseCircle,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { useV2State } from "@/hooks/useV2State";
import {
  readIncognitoShieldV2,
  writeIncognitoShieldV2,
} from "@/lib/v2/date2V2State";
import { authService } from "@/services/auth/authService";

const SETTINGS_LINKS: readonly {
  title: string;
  subtitle: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    title: "Notifications",
    subtitle: "In-app events, matches, date plans, and saved alerts",
    href: "/notifications",
    icon: Bell,
  },
  {
    title: "Help & 24/7 Safety",
    subtitle: "Emergency guidance, web FAQs, and local support notes",
    href: "/help",
    icon: HelpCircle,
  },
  {
    title: "Privacy & Safety Hub",
    subtitle: "Pause discovery, blocked accounts, and incognito shield",
    href: "/privacy",
    icon: Shield,
  },
  {
    title: "Subscription & Billing",
    subtitle: "Free, Basic (₹50/mo), and Pro (₹100/mo) Demo plans",
    href: "/plans",
    icon: CreditCard,
  },
  {
    title: "About Date²",
    subtitle: "Inclusive manifesto & web preview summary",
    href: "/about",
    icon: Info,
  },
  {
    title: "Terms & Conditions",
    subtitle: "Public user safety & platform rules",
    href: "/terms",
    icon: FileText,
  },
  {
    title: "Privacy Policy",
    subtitle: "Public biometric & data disclosures",
    href: "/privacy-policy",
    icon: ShieldCheck,
  },
];

export function SettingsV2Screen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const { isDiscoveryPaused } = useDiscoveryStatus();

  const togglePrivacy = (
    key: "showOnlineStatus" | "readReceipts" | "incognitoMode"
  ) => {
    const nextValue =
      key === "incognitoMode"
        ? !readIncognitoShieldV2()
        : !state.privacy[key];
    if (key === "incognitoMode") {
      writeIncognitoShieldV2(nextValue);
    }
    updateState((prev) => ({
      ...prev,
      privacy: {
        ...prev.privacy,
        [key]: nextValue,
      },
    }));
  };

  const handleLogout = async () => {
    await authService.logout().catch(() => {});
    router.replace("/welcome");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="Settings"
        eyebrow="YOUR SPACE"
        title="Settings"
        subtitle="Manage notifications, privacy toggles, help, legal notices, and account access."
        backHref="/profile"
      >
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left Column: Destinations (Notifications, Help, About, Terms, Privacy Policy, Plans) */}
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                App &amp; Support Pages
              </h2>
              <div className="space-y-2.5">
                {SETTINGS_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex min-h-[60px] items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 text-left transition-colors hover:bg-[var(--d2-pale-lime)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--d2-card)] text-[var(--d2-blue)]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--d2-ink)]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--d2-muted)]">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
                    </Link>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Discovery Status, Privacy Toggles, Sign Out */}
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                Visibility &amp; Receipts
              </h2>

              <Link
                href="/profile/pause"
                className="flex min-h-[60px] items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-left transition-colors hover:opacity-90"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <PauseCircle className="h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                      Pause discovery
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--d2-pale-lime-muted)]">
                      {isDiscoveryPaused
                        ? "Paused — hidden from new profiles"
                        : "Active — visible in Home"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--d2-pale-lime-muted)]" />
              </Link>

              <div className="space-y-2.5">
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
                      subtitle: "Preference stored locally on this device.",
                    },
                  ] as const
                ).map((item) => {
                  const enabled =
                    item.key === "incognitoMode"
                      ? readIncognitoShieldV2() || state.privacy.incognitoMode
                      : state.privacy[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePrivacy(item.key)}
                      className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] border px-4 py-3 text-left transition-colors ${
                        enabled
                          ? "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
                          : "border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                          {item.subtitle}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                          enabled
                            ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                            : "bg-[var(--d2-card)] text-[var(--d2-muted)]"
                        }`}
                      >
                        {enabled ? "On" : "Off"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[14px] border border-[var(--d2-danger)]/45 bg-[var(--d2-danger-soft)] px-4 text-sm font-bold text-[var(--d2-danger)] transition-opacity hover:opacity-90"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </section>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
