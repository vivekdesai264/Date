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
<<<<<<< HEAD
  if (
    pathname.startsWith("/profile") ||
    pathname.startsWith("/privacy")
  ) {
=======
  if (pathname.startsWith("/profile") || pathname.startsWith("/privacy")) {
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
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
        fixedViewport
          ? "h-[100dvh] overflow-hidden"
          : "min-h-[100dvh] overflow-x-hidden"
      } transition-colors duration-200 ${
        darkSurface
          ? "bg-[var(--ink)] text-[var(--white)]"
          : "bg-[var(--white)] text-[var(--ink)]"
      }`}
    >
      <div
        className={
          fixedViewport
            ? "h-full w-full overflow-hidden"
            : "min-h-[100dvh] w-full min-w-0 overflow-x-hidden"
        }
      >
        {/* Desktop Fixed Left Navigation Rail */}
        <aside
          aria-label="Primary navigation"
          className={`hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[240px] lg:flex-col lg:justify-between lg:overflow-y-auto border-r px-3.5 py-5 ${
            darkSurface
              ? "border-[var(--ink-hover)] bg-[var(--ink)]"
              : "border-[var(--line)] bg-[var(--white)]"
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center px-2">
              <Link
                href="/home"
                className="inline-flex min-h-[48px] items-center rounded-[12px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
              >
                <Date2Logo height={24} inverted={darkSurface} />
              </Link>
            </div>

            <nav className="space-y-1">
              {PRIMARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = currentNav === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex min-h-[48px] items-center gap-3 rounded-full px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                      isActive
                        ? "bg-[var(--lime)] font-bold text-[var(--ink)]"
                        : darkSurface
                          ? "font-semibold text-[var(--line)] hover:bg-[var(--ink-hover)]"
                          : "font-semibold text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 shrink-0 ${
                        isActive ? "stroke-[2.3] text-[var(--ink)]" : ""
                      }`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div
              className={`border-t pt-3.5 ${
                darkSurface ? "border-[var(--ink-hover)]" : "border-[var(--line)]"
              }`}
            >
              <p
                className={`px-3 text-[11px] font-semibold uppercase tracking-[0.08em] ${
                  darkSurface ? "text-[var(--line)]" : "text-[var(--muted)]"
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
                      className={`flex min-h-[40px] items-center gap-3 rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                        active
                          ? darkSurface
                            ? "bg-[var(--lime)] text-[var(--ink)]"
                            : "bg-[var(--lime-soft)] text-[var(--ink)]"
                          : darkSurface
                            ? "text-[var(--line)] hover:bg-[var(--ink-hover)]"
                            : "text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-[var(--ink)]" : ""
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          <div
            className={`mt-4 space-y-3 border-t pt-3 ${
              darkSurface ? "border-[var(--ink-hover)]" : "border-[var(--line)]"
            }`}
          >
            {discoveryPaused && (
              <Link
                href="/privacy"
                className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              >
                <PauseCircle className="h-4 w-4 shrink-0 text-[var(--ink)]" />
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
                ? "border-[var(--ink-hover)] bg-[var(--ink)]"
                : "border-[var(--line)] bg-[var(--white)]"
            }`}
          >
            <div
              className={`mx-auto flex min-w-0 items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5 lg:px-6 ${
                fixedViewport ? "max-w-6xl" : "max-w-4xl"
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
                {(backHref || onBack) && (
                  <button
                    type="button"
                    onClick={handleBackClick}
                    aria-label="Go back"
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors sm:h-12 sm:w-12 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                      darkSurface
                        ? "bg-[var(--ink-hover)] text-[var(--white)] hover:opacity-90"
                        : "border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] hover:bg-[var(--sage)]"
                    }`}
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                <div className="min-w-0 flex-1">
                  {eyebrow ? (
                    <div className="flex min-w-0 flex-col">
                      <span
                        aria-hidden="true"
                        className="mb-1 h-1 w-8 rounded-full bg-[var(--lime)]"
                      />
                      <p
                        className={`truncate text-[10px] font-semibold uppercase tracking-[0.06em] sm:text-[11px] sm:tracking-[0.08em] ${
                          darkSurface ? "text-[var(--lime)]" : "text-[var(--muted)]"
                        }`}
                      >
                        {eyebrow}
                      </p>
                    </div>
                  ) : (
                    <Link
                      href="/home"
                      className="inline-flex min-h-[44px] items-center rounded-[12px] lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
                    >
                      <Date2Logo height={22} inverted={darkSurface} />
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                {rightSlot}
<<<<<<< HEAD
                <div className="shrink-0 lg:hidden">
                  <ProfileAccountMenu theme="date2" isDark={darkSurface} />
=======
                {!pathname.startsWith("/plans") && (
                  <SubscriptionLinkPill
                    variant={darkSurface ? "dark" : "compact"}
                  />
                )}
                <div className="lg:hidden">
                  <ProfileAccountMenu theme="date2" />
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                </div>
              </div>
            </div>
          </header>

          {/* Page Content Container */}
          <main
            className={`mx-auto w-full min-w-0 flex-1 ${
              fixedViewport
                ? "min-h-0 flex flex-col max-w-6xl overflow-hidden px-3 py-2.5 sm:px-4 sm:py-3 lg:px-6"
                : "max-w-4xl overflow-x-hidden px-3.5 py-4 sm:px-4 sm:py-5 lg:px-6"
            }`}
          >
            {(title || subtitle) && (
              <div className="mb-4 shrink-0">
                {!eyebrow && (
                  <div
                    aria-hidden="true"
                    className="mb-2.5 h-1 w-8 rounded-full bg-[var(--lime)]"
                  />
                )}
                {title && (
                  <h1
                    className={`text-[28px] font-semibold leading-[34px] tracking-tight sm:text-[32px] sm:leading-[38px] ${
                      darkSurface ? "text-[var(--white)]" : "text-[var(--ink)]"
                    }`}
                  >
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p
                    className={`mt-1.5 text-base leading-6 ${
                      darkSurface ? "text-[var(--line)]" : "text-[var(--muted)]"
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

      {/* Mobile / Tablet Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className={`fixed inset-x-0 bottom-0 z-40 border-t px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden ${
          darkSurface
            ? "border-[var(--ink-hover)] bg-[var(--ink)]"
            : "border-[var(--line)] bg-[var(--white)] backdrop-blur-md"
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
                className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-[12px] px-2 py-1 text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                  isActive
                    ? darkSurface
                      ? "font-bold text-[var(--lime)]"
                      : "font-bold text-[var(--ink)]"
                    : darkSurface
                      ? "font-semibold text-[var(--line)] hover:text-[var(--white)]"
                      : "font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                    isActive
                      ? "bg-[var(--lime)] text-[var(--ink)]"
                      : ""
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${isActive ? "stroke-[2.3]" : ""}`}
                  />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
