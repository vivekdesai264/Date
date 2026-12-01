"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Compass,
  CreditCard,
  Gamepad2,
  Heart,
  Home,
  MessageCircle,
  PauseCircle,
  ShieldCheck,
  User,
  Video,
} from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { SubscriptionLinkPill } from "@/components/v2/SubscriptionLinkPill";
import { readDiscoveryPausedV2 } from "@/lib/v2/date2V2State";

export type PrimaryNavKey = "home" | "explore" | "likes" | "chats" | "profile";

interface AppShellV2Props {
  activeNav?: PrimaryNavKey;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  darkSurface?: boolean;
  fixedViewport?: boolean;
  children: React.ReactNode;
}

const PRIMARY_NAV_ITEMS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "home", label: "Home", href: "/home", icon: Home },
  { key: "explore", label: "Explore", href: "/explore", icon: Compass },
  { key: "likes", label: "Likes", href: "/likes", icon: Heart },
  { key: "chats", label: "Chats", href: "/chats", icon: MessageCircle },
  { key: "profile", label: "Profile", href: "/profile", icon: User },
];

const SECONDARY_SHORTCUTS = [
  { label: "Icebreakers", href: "/icebreakers", icon: Gamepad2 },
  { label: "Video Call", href: "/video-call", icon: Video },
  { label: "Privacy", href: "/privacy", icon: ShieldCheck },
  { label: "Subscription & Billing", href: "/plans", icon: CreditCard },
] as const;

function resolveActiveNav(
  pathname: string,
  explicit?: PrimaryNavKey
): PrimaryNavKey {
  if (explicit) return explicit;
  if (pathname.startsWith("/explore") || pathname.startsWith("/discovery-preferences")) {
    return "explore";
  }
  if (pathname.startsWith("/likes")) return "likes";
  if (
    pathname.startsWith("/chats") ||
    pathname.startsWith("/date-planner") ||
    pathname.startsWith("/video-call")
  ) {
    return "chats";
  }
  if (pathname.startsWith("/profile") || pathname.startsWith("/privacy")) {
    return "profile";
  }
  return "home";
}

export function AppShellV2({
  activeNav,
  eyebrow,
  title,
  subtitle,
  backHref,
  onBack,
  rightSlot,
  darkSurface = false,
  fixedViewport = false,
  children,
}: AppShellV2Props) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = resolveActiveNav(pathname, activeNav);
  const [discoveryPaused, setDiscoveryPaused] = useState(false);

  useEffect(() => {
    setDiscoveryPaused(readDiscoveryPausedV2());
  }, [pathname]);

  const handleBackClick = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (backHref) {
      router.push(backHref);
      return;
    }
    router.back();
  };

  return (
    <div
      className={`${
        fixedViewport ? "h-[100dvh] overflow-hidden" : "min-h-[100dvh]"
      } transition-colors duration-200 ${
        darkSurface
          ? "bg-[#1C2134] text-white"
          : "bg-[#FBFBF5] text-[#1C2134]"
      }`}
    >
      <div className={fixedViewport ? "h-full w-full" : "min-h-[100dvh] w-full"}>
        {/* Desktop Fixed Left Navigation Rail (anchored in place, never scrolls away) */}
        <aside
          aria-label="Primary navigation"
          className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[240px] lg:flex-col lg:justify-between lg:overflow-y-auto border-r px-3.5 py-5 ${
            darkSurface
              ? "border-[#2A304A] bg-[#1C2134]"
              : "border-[#B8DDF0]/70 bg-white"
          }`}
        >
          <div className="space-y-4">
            {/* Official DaTe² Wordmark */}
            <div className="flex items-center justify-between px-2">
              <Link
                href="/home"
                className="inline-flex min-h-[48px] items-center rounded-[8px] px-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
              >
                <Date2Logo height={24} inverted={darkSurface} />
              </Link>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  discoveryPaused
                    ? "bg-[#EE78A4]/20 text-[#1C2134] dark:text-white"
                    : darkSurface
                      ? "bg-[#2A304A] text-[#7DE8E8]"
                      : "bg-[#E8F4F8] text-[#1C2134] border border-[#B8DDF0]"
                }`}
              >
                {discoveryPaused ? "Paused" : "Active"}
              </span>
            </div>

            {/* Primary 5-Tab Nav */}
            <nav className="space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentNav === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex min-h-[48px] items-center gap-3 rounded-[16px] px-3.5 py-2 text-sm font-semibold transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0] ${
                      isActive
                        ? darkSurface
                          ? "bg-[#2A304A] text-white border border-[#7DE8E8]/30"
                          : "bg-[#1C2134] text-white shadow-sm"
                        : darkSurface
                          ? "text-[#E8EAFO] hover:bg-[#2A304A]/60"
                          : "text-[#505A78] hover:bg-[#E8F4F8] hover:text-[#1C2134]"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        isActive ? "text-[#2ED8C8]" : ""
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Quick Tools & All Screens Shortcuts */}
            <div
              className={`border-t pt-3.5 ${
                darkSurface ? "border-[#2A304A]" : "border-[#B8DDF0]/50"
              }`}
            >
              <p
                className={`px-3 text-[11px] font-semibold uppercase tracking-[0.08em] ${
                  darkSurface ? "text-[#E8EAFO]/70" : "text-[#6B6D80]"
                }`}
              >
                All Flows
              </p>
              <nav className="mt-1.5 space-y-0.5">
                {SECONDARY_SHORTCUTS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex min-h-[40px] items-center gap-3 rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0] ${
                        active
                          ? darkSurface
                            ? "bg-[#2A304A] text-[#7DE8E8]"
                            : "bg-[#D6EEF8] text-[#1C2134]"
                          : darkSurface
                            ? "text-[#E8EAFO]/85 hover:bg-[#2A304A]/50"
                            : "text-[#505A78] hover:bg-[#E8F4F8] hover:text-[#1C2134]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[#2ED8C8]" : ""
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Account Menu / Paused Hint */}
          <div
            className={`mt-4 space-y-3 border-t pt-3 ${
              darkSurface ? "border-[#2A304A]" : "border-[#B8DDF0]/50"
            }`}
          >
            {discoveryPaused && (
              <Link
                href="/privacy"
                className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[#B8DDF0] bg-[#E8F4F8] px-3 py-2 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]"
              >
                <PauseCircle className="h-4 w-4 shrink-0 text-[#2ED8C8]" />
                <span>Discovery paused · Resume</span>
              </Link>
            )}
            <div className="w-full px-1">
              <ProfileAccountMenu
                theme="date2"
                isDark={darkSurface}
                menuPlacement="top-left"
              />
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div
          className={`flex min-w-0 flex-1 flex-col ${
            fixedViewport
              ? "h-[100dvh] overflow-hidden pb-[66px] lg:pb-0 lg:pl-[240px]"
              : "min-h-[100dvh] pb-20 lg:pb-6 lg:pl-[240px]"
          }`}
        >
          {/* Sticky Top Bar */}
          <header
            className={`shrink-0 sticky top-0 z-30 border-b backdrop-blur-md ${
              darkSurface
                ? "border-[#2A304A] bg-[#1C2134]/95"
                : "border-[#B8DDF0]/60 bg-[#FBFBFB]/95"
            }`}
          >
            <div
              className={`mx-auto flex items-center justify-between gap-3 px-4 py-2.5 lg:px-6 ${
                fixedViewport ? "max-w-6xl" : "max-w-4xl"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {(backHref || onBack) && (
                  <button
                    type="button"
                    onClick={handleBackClick}
                    aria-label="Go back"
                    className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0] ${
                      darkSurface
                        ? "bg-[#2A304A] text-white hover:bg-[#353D5E]"
                        : "bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                    }`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                <div className="min-w-0">
                  {eyebrow ? (
                    <div className="flex flex-col">
                      <span
                        aria-hidden="true"
                        className={`mb-1 h-1 w-8 rounded-full ${
                          darkSurface ? "bg-[#7DE8E8]" : "bg-[#2ED8C8]"
                        }`}
                      />
                      <p
                        className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
                          darkSurface ? "text-[#7DE8E8]" : "text-[#505A78]"
                        }`}
                      >
                        {eyebrow}
                      </p>
                    </div>
                  ) : (
                    <Link
                      href="/home"
                      className="inline-flex min-h-[48px] items-center rounded-[8px] lg:hidden focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
                    >
                      <Date2Logo height={22} inverted={darkSurface} />
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {rightSlot}
                {!pathname.startsWith("/plans") && (
                  <SubscriptionLinkPill
                    variant={darkSurface ? "dark" : "compact"}
                  />
                )}
                <div className="lg:hidden">
                  <ProfileAccountMenu theme="date2" />
                </div>
              </div>
            </div>
          </header>

          {/* Page Content Container */}
          <main
            className={`mx-auto w-full flex-1 ${
              fixedViewport
                ? "min-h-0 flex flex-col max-w-6xl overflow-hidden px-3 py-2.5 sm:px-4 sm:py-3 lg:px-6"
                : "max-w-4xl px-4 py-4 sm:py-5 lg:px-6"
            }`}
          >
            {(title || subtitle) && (
              <div className="mb-4 shrink-0">
                {!eyebrow && (
                  <div
                    aria-hidden="true"
                    className={`mb-2.5 h-1 w-8 rounded-full ${
                      darkSurface ? "bg-[#7DE8E8]" : "bg-[#2ED8C8]"
                    }`}
                  />
                )}
                {title && (
                  <h1
                    className={`text-[28px] font-semibold leading-[34px] tracking-tight sm:text-[32px] sm:leading-[38px] ${
                      darkSurface ? "text-white" : "text-[#1C2134]"
                    }`}
                  >
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p
                    className={`mt-1.5 text-base leading-6 ${
                      darkSurface ? "text-[#E8EAFO]" : "text-[#505A78]"
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Mobile / Tablet Bottom 5-Tab Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className={`fixed inset-x-0 bottom-0 z-40 border-t px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden ${
          darkSurface
            ? "border-[#2A304A] bg-[#1C2134]/95"
            : "border-[#B8DDF0]/70 bg-white/95 backdrop-blur-md"
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentNav === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-[8px] px-2 py-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? darkSurface
                      ? "text-[#7DE8E8]"
                      : "text-[#1C2134]"
                    : darkSurface
                      ? "text-[#E8EAFO]/70 hover:text-white"
                      : "text-[#6B6D80] hover:text-[#1C2134]"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    isActive && !darkSurface ? "stroke-[2.4]" : ""
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
