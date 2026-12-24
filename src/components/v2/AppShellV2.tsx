"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarHeart,
  ChevronLeft,
  Compass,
  CreditCard,
  Heart,
  Home,
  MessageCircle,
  Moon,
  MoreHorizontal,
  PauseCircle,
  PencilLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  Video,
  X,
} from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { DATE2_STORAGE_KEYS, readDate2Storage } from "@/lib/storage/date2Storage";
import { chatService } from "@/services/chat/chatService";
import type { AuthUser } from "@/services/auth/types";

export type PrimaryNavKey =
  | "home"
  | "explore"
  | "likes"
  | "chats"
  | "profile"
  | "icebreakers"
  | "video-call"
  | "privacy"
  | "plans";

export type SidebarBehaviorMode = "hover-expand" | "static";

/**
 * Toggle to "static" (or pass sidebarMode="static" to AppShellV2) to restore
 * the fixed 240px desktop sidebar at lg+ without hover-expand overlay.
 */
export const DEFAULT_SIDEBAR_MODE: SidebarBehaviorMode = "hover-expand";

interface AppShellV2Props {
  activeNav?: PrimaryNavKey;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  topBarTitle?: string;
  backHref?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  headerRightSlot?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (next: string) => void;
  searchPlaceholder?: string;
  darkSurface?: boolean;
  fixedViewport?: boolean;
  desktopFitViewport?: boolean;
  sidebarMode?: SidebarBehaviorMode;
  wide?: boolean;
  children: React.ReactNode;
}

const DISCOVER_NAV_ITEMS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { key: "home", label: "Home", href: "/home", icon: Home },
  { key: "explore", label: "Explore", href: "/explore", icon: Compass },
  { key: "likes", label: "Likes", href: "/likes", icon: Heart },
  { key: "chats", label: "Chats", href: "/chats", icon: MessageCircle },
  { key: "profile", label: "Profile", href: "/profile", icon: User },
];

const YOUR_SPACE_NAV_ITEMS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  { key: "icebreakers", label: "Icebreakers", href: "/icebreakers", icon: Sparkles },
  { key: "video-call", label: "Video Call", href: "/video-call", icon: Video },
  { key: "privacy", label: "Privacy", href: "/privacy", icon: ShieldCheck },
  {
    key: "plans",
    label: "Subscription & Billing",
    href: "/plans",
    icon: CreditCard,
  },
];

const MOBILE_PRIMARY_TABS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "home", label: "Home", href: "/home", icon: Home },
  { key: "explore", label: "Explore", href: "/explore", icon: Compass },
  { key: "likes", label: "Likes", href: "/likes", icon: Heart },
  { key: "chats", label: "Chats", href: "/chats", icon: MessageCircle },
];

const MORE_DRAWER_ITEMS: readonly {
  label: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    label: "Profile",
    description: "Photos, bio, prompts & interests",
    href: "/profile",
    icon: User,
  },
  {
    label: "Icebreakers",
    description: "Prompts & two-player games",
    href: "/icebreakers",
    icon: Sparkles,
  },
  {
    label: "Video Call",
    description: "Camera & mic check before calls",
    href: "/video-call",
    icon: Video,
  },
  {
    label: "Privacy & Safety",
    description: "Visibility, blocklist & safety",
    href: "/privacy",
    icon: ShieldCheck,
  },
  {
    label: "Subscription & Billing",
    description: "Plans, passes & billing log",
    href: "/plans",
    icon: CreditCard,
  },
  {
    label: "Discovery Preferences",
    description: "Distance, age range & intention",
    href: "/discovery-preferences",
    icon: SlidersHorizontal,
  },
  {
    label: "Date Planner",
    description: "Plan shared dates & itineraries",
    href: "/date-planner",
    icon: CalendarHeart,
  },
  {
    label: "Profile Prompts",
    description: "Choose and edit your profile prompt",
    href: "/profile/prompts",
    icon: PencilLine,
  },
];

function resolveActiveNav(
  pathname: string,
  explicit?: PrimaryNavKey
): PrimaryNavKey {
  if (pathname.startsWith("/icebreakers") || pathname.startsWith("/games")) {
    return "icebreakers";
  }
  if (pathname.startsWith("/video-call") || pathname.startsWith("/chats/call")) {
    return "video-call";
  }
  if (pathname.startsWith("/privacy")) {
    return "privacy";
  }
  if (pathname.startsWith("/plans")) {
    return "plans";
  }
  if (explicit) return explicit;
  if (
    pathname.startsWith("/explore") ||
    pathname.startsWith("/discovery-preferences")
  ) {
    return "explore";
  }
  if (pathname.startsWith("/likes")) return "likes";
  if (pathname.startsWith("/chats") || pathname.startsWith("/date-planner")) {
    return "chats";
  }
  if (pathname.startsWith("/profile")) {
    return "profile";
  }
  return "home";
}

function computeAgeFromDob(dob?: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && now.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age >= 18 && age <= 120 ? age : null;
}

interface ShellUserMeta {
  username?: string;
  displayName?: string;
  age: number | null;
  sublabel?: string;
}

export function AppShellV2({
  activeNav,
  eyebrow,
  title,
  subtitle,
  topBarTitle: _unusedTopBarTitle,
  backHref,
  onBack,
  rightSlot,
  headerRightSlot,
  searchValue: _unusedSearchValue,
  onSearchChange: _unusedOnSearchChange,
  searchPlaceholder: _unusedSearchPlaceholder,
  darkSurface = false,
  fixedViewport = false,
  desktopFitViewport = false,
  sidebarMode = DEFAULT_SIDEBAR_MODE,
  children,
}: AppShellV2Props) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = resolveActiveNav(pathname, activeNav);
  const { isDiscoveryPaused: discoveryPaused } = useDiscoveryStatus();

  const [moreOpen, setMoreOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const [userMeta, setUserMeta] = useState<ShellUserMeta>({
    age: null,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedTheme = window.localStorage.getItem(DATE2_STORAGE_KEYS.theme);
    const dark =
      savedTheme === "dark" ||
      document.documentElement.classList.contains("dark");
    if (savedTheme === "dark") {
      document.documentElement.classList.add("dark");
    }
    setIsDarkTheme(dark);

    const sessionUser = readDate2Storage<AuthUser | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    const spectrumKey = `date2_v1_spectrum_${sessionUser?.id ?? "guest"}`;
    const extras = readDate2Storage<{
      displayName?: string;
      firstName?: string;
      dob?: string;
      pronouns?: string;
    } | null>(spectrumKey, null);

    const displayName =
      extras?.displayName?.trim() ||
      extras?.firstName?.trim() ||
      sessionUser?.username ||
      undefined;
    const age = computeAgeFromDob(extras?.dob);
    const sublabel =
      extras?.pronouns?.trim() ||
      (sessionUser?.username ? `@${sessionUser.username}` : undefined);

    setUserMeta({
      username: sessionUser?.username,
      displayName,
      age,
      sublabel,
    });
  }, [pathname]);

  useEffect(() => {
    const controller = new AbortController();
    chatService
      .getConversations(controller.signal)
      .then((res) => {
        const totalUnread = (res.conversations ?? []).reduce(
          (sum, c) => sum + (c.unreadCount || 0),
          0
        );
        setUnreadCount(totalUnread);
      })
      .catch(() => {
        // Ignore abort / network errors for badge count
      });
    return () => controller.abort();
  }, [pathname]);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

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

  const handleToggleDark = () => {
    if (typeof document === "undefined") return;
    const nextDark = !isDarkTheme;
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        DATE2_STORAGE_KEYS.theme,
        nextDark ? "dark" : "light"
      );
    } catch {
      // Ignore storage failures
    }
    setIsDarkTheme(nextDark);
  };

  void _unusedTopBarTitle;
  void _unusedSearchValue;
  void _unusedOnSearchChange;
  void _unusedSearchPlaceholder;
  const logoInverted = isDarkTheme || darkSurface;
  const isMoreTabActive =
    currentNav === "profile" ||
    currentNav === "icebreakers" ||
    currentNav === "video-call" ||
    currentNav === "privacy" ||
    currentNav === "plans";

  return (
    <div
      data-date2-theme="discover"
      data-sidebar-mode={sidebarMode}
      data-client-theme=""
      className={`${
        fixedViewport
          ? "h-[100dvh] overflow-hidden"
          : "min-h-[100dvh] overflow-x-hidden"
      } bg-[var(--d2-canvas)] text-[var(--d2-ink)] transition-colors duration-200`}
    >
      <div
        className={
          fixedViewport
            ? "flex h-full w-full min-w-0 overflow-hidden"
            : "flex min-h-[100dvh] w-full min-w-0 overflow-x-hidden"
        }
      >
        {/* Desktop (md+) Collapsible Left Rail (hover-expand overlay or static via data-sidebar-mode) */}
        <aside
          aria-label="Primary navigation"
          className="d2-rail hidden md:fixed md:inset-y-0 md:left-0 md:z-40 md:flex md:flex-col md:justify-between md:overflow-y-auto md:overflow-x-hidden border-r border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 py-5"
        >
          <div className="space-y-4">
            {/* Brand Logo (full intended 24px height / 49px width — never crushed) */}
            <div className="flex items-center justify-start pl-[1.5px]">
              <Link
                href="/home"
                aria-label="Date² Home"
                className="inline-flex min-h-[44px] items-center rounded-[10px]"
              >
                <Date2Logo
                  height={24}
                  inverted={logoInverted}
                  className="!max-w-none shrink-0"
                />
              </Link>
            </div>

            {/* DISCOVER Section */}
            <div className="space-y-1.5">
              <p className="d2-rail-section-label h-4 px-4 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                DISCOVER
              </p>
              <nav aria-label="Discover" className="space-y-1">
                {DISCOVER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentNav === item.key;
                  const showBadge = item.key === "chats" && unreadCount > 0;
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex min-h-[44px] w-full items-center justify-start gap-3 rounded-[10px] px-4 py-2 text-sm transition-colors ${
                        isActive
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)]"
                          : "font-medium text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)] hover:text-[var(--d2-ink)]"
                      }`}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                        <Icon
                          strokeWidth={1.9}
                          className={`h-5 w-5 shrink-0 ${
                            isActive ? "text-[var(--d2-ink-on-lime)]" : ""
                          }`}
                        />
                      </span>
                      <span className="d2-rail-label flex-1">
                        {item.label}
                      </span>
                      {showBadge && (
                        <span
                          className={`d2-rail-badge-pill inline-flex shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            isActive
                              ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                              : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                      {showBadge && (
                        <span
                          aria-hidden="true"
                          className="d2-rail-badge-dot absolute right-3 top-2.5 h-2 w-2 rounded-full bg-[var(--d2-blue)]"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* YOUR SPACE Section */}
            <div className="space-y-1.5 border-t border-[var(--d2-hairline)] pt-4">
              <p className="d2-rail-section-label h-4 px-4 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                YOUR SPACE
              </p>
              <nav aria-label="Your space" className="space-y-1">
                {YOUR_SPACE_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentNav === item.key;
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      title={item.label}
                      aria-label={item.label}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-[44px] w-full items-center justify-start gap-3 rounded-[10px] px-4 py-2 text-sm transition-colors ${
                        isActive
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)]"
                          : "font-medium text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)] hover:text-[var(--d2-ink)]"
                      }`}
                    >
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                        <Icon
                          strokeWidth={1.9}
                          className={`h-5 w-5 shrink-0 ${
                            isActive ? "text-[var(--d2-ink-on-lime)]" : ""
                          }`}
                        />
                      </span>
                      <span className="d2-rail-label flex-1">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Rail Footer: Discovery Pause Notice, Dark Mode + User Card */}
          <div className="mt-4 space-y-2 border-t border-[var(--d2-hairline)] pt-3">
            {discoveryPaused && (
              <Link
                href="/privacy"
                title="Discovery paused · Resume"
                aria-label="Discovery paused · Resume"
                className="flex min-h-[44px] w-full items-center justify-start gap-3 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-2 text-xs font-semibold text-[var(--d2-pale-lime-ink)] hover:opacity-90"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                  <PauseCircle strokeWidth={1.9} className="h-5 w-5 shrink-0" />
                </span>
                <span className="d2-rail-label flex-1">
                  Discovery paused
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={handleToggleDark}
              aria-label={
                isDarkTheme ? "Switch to light mode" : "Switch to dark mode"
              }
              title={isDarkTheme ? "Light mode" : "Dark mode"}
              className="flex min-h-[44px] w-full items-center justify-start gap-3 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-2 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-pale-lime)]"
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                {isDarkTheme ? (
                  <Sun strokeWidth={1.9} className="h-5 w-5 shrink-0" />
                ) : (
                  <Moon strokeWidth={1.9} className="h-5 w-5 shrink-0" />
                )}
              </span>
              <span className="d2-rail-label flex-1 text-left">
                {isDarkTheme ? "Light mode" : "Dark mode"}
              </span>
            </button>

            <ProfileAccountMenu
              theme="date2"
              variant="rail-card"
              username={userMeta.username}
              displayName={userMeta.displayName}
              age={userMeta.age}
              sublabel={userMeta.sublabel}
              isDark={isDarkTheme}
              menuPlacement="top-left"
              onThemeChange={setIsDarkTheme}
            />
          </div>
        </aside>

        {/* Main Column (always stays padded at collapsed width in hover-expand mode so content never jumps) */}
        <div
          className={`d2-main-column flex min-w-0 flex-1 flex-col ${
            fixedViewport
              ? "h-[100dvh] overflow-hidden"
              : desktopFitViewport
                ? "d2-shell-lg-fit min-h-[100dvh]"
                : "min-h-[100dvh]"
          }`}
        >
          {/* Main Page Container (no global top header bar) */}
          <main
            className={`mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8 ${
              fixedViewport
                ? "flex min-h-0 flex-col overflow-hidden pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-6"
                : desktopFitViewport
                  ? "d2-main-lg-fit pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6 lg:pb-4"
                  : "pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-6"
            }`}
          >
            {(backHref ||
              onBack ||
              eyebrow ||
              title ||
              subtitle ||
              rightSlot ||
              headerRightSlot) && (
              <div className="mb-4 flex min-w-0 shrink-0 flex-wrap items-end justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                  {(backHref || onBack) && (
                    <button
                      type="button"
                      onClick={handleBackClick}
                      aria-label="Go back"
                      className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-pale-lime)]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                  )}
                  <div className="min-w-0">
                    {eyebrow && (
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                        {eyebrow}
                      </p>
                    )}
                    {title && (
                      <h1 className="mt-1 text-[26px] font-bold leading-[1.15] tracking-[-0.02em] text-[var(--d2-ink)] sm:text-[32px]">
                        {title}
                      </h1>
                    )}
                    {subtitle && (
                      <p className="mt-1 text-sm text-[var(--d2-muted)]">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
                {(rightSlot || headerRightSlot) && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {rightSlot}
                    {headerRightSlot}
                  </div>
                )}
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      {/* Mobile (<768px) Bottom Navigation Bar with safe-area insets */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
          {MOBILE_PRIMARY_TABS.map((item) => {
            const Icon = item.icon;
            const isActive = currentNav === item.key && !moreOpen;
            const showDot = item.key === "chats" && unreadCount > 0;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 py-1 text-[11px] transition-colors ${
                  isActive
                    ? "font-bold text-[var(--d2-ink)]"
                    : "font-medium text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                    isActive
                      ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : ""
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate">{item.label}</span>
                {showDot && (
                  <span
                    aria-label={`${unreadCount} unread messages`}
                    className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-[var(--d2-blue)]"
                  />
                )}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[10px] px-1 py-1 text-[11px] transition-colors ${
              moreOpen || isMoreTabActive
                ? "font-bold text-[var(--d2-ink)]"
                : "font-medium text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
            }`}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                moreOpen || isMoreTabActive
                  ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                  : ""
              }`}
            >
              <MoreHorizontal className="h-[18px] w-[18px]" />
            </span>
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Destinations Sheet */}
      {moreOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="More destinations"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] w-full overflow-y-auto rounded-t-[24px] border-t border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 text-[var(--d2-ink)]"
          >
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                  YOUR SPACE &amp; TOOLS
                </p>
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  More destinations
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {MORE_DRAWER_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex min-h-[56px] items-center gap-3 rounded-[14px] border px-3.5 py-2.5 transition-colors ${
                      active
                        ? "border-transparent bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                        : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
                        active
                          ? "bg-[var(--d2-card)] text-[var(--d2-ink)]"
                          : "bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p
                        className={`truncate text-xs ${
                          active
                            ? "text-[var(--d2-ink-on-lime)] opacity-80"
                            : "text-[var(--d2-muted)]"
                        }`}
                      >
                        {item.description}
                      </p>
                    </div>
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={handleToggleDark}
                className="mt-1 flex min-h-[52px] items-center justify-between rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 py-2.5 text-sm font-semibold text-[var(--d2-ink)]"
              >
                <span className="flex items-center gap-3">
                  {isDarkTheme ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                  <span>{isDarkTheme ? "Switch to Light mode" : "Switch to Dark mode"}</span>
                </span>
              </button>

              <div className="mt-1 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-2">
                <ProfileAccountMenu
                  theme="date2"
                  variant="rail-card"
                  username={userMeta.username}
                  displayName={userMeta.displayName}
                  age={userMeta.age}
                  sublabel={userMeta.sublabel}
                  isDark={isDarkTheme}
                  menuPlacement="top-left"
                  onThemeChange={setIsDarkTheme}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
