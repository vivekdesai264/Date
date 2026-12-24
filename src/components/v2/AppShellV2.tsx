"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Compass,
  CreditCard,
  Flame,
  Heart,
  Home,
  MessageCircle,
  Moon,
  MoreHorizontal,
  PauseCircle,
  PencilLine,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Ticket,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { SafetyHudWidget } from "@/components/companions/SafetyHudWidget";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { DATE2_STORAGE_KEYS, readDate2Storage } from "@/lib/storage/date2Storage";
import { chatService } from "@/services/chat/chatService";
import type { AuthUser } from "@/services/auth/types";

export type PrimaryNavKey =
  | "feed"
  | "home"
  | "explore"
  | "likes"
  | "chats"
  | "profile"
  | "icebreakers"
  | "companions"
  | "vouchers"
  | "video-call"
  | "privacy"
  | "plans";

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
  wide?: boolean;
  children: React.ReactNode;
}

const DISCOVER_NAV_ITEMS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "feed", label: "Feed", href: "/feed", icon: Flame },
  { key: "home", label: "Match", href: "/home", icon: Home },
  { key: "explore", label: "Explore", href: "/explore", icon: Compass },
  { key: "likes", label: "Likes", href: "/likes", icon: Heart },
  { key: "chats", label: "Chats", href: "/chats", icon: MessageCircle },
  { key: "profile", label: "Profile", href: "/profile", icon: User },
];

const YOUR_SPACE_NAV_ITEMS: readonly {
  key: PrimaryNavKey;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: "icebreakers", label: "Icebreakers", href: "/icebreakers", icon: Sparkles },
  { key: "companions", label: "Companions", href: "/companions", icon: Users },
  { key: "vouchers", label: "Vouchers", href: "/vouchers", icon: Ticket },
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
  { key: "feed", label: "Feed", href: "/feed", icon: Flame },
  { key: "icebreakers", label: "Games", href: "/icebreakers", icon: Sparkles },
  { key: "home", label: "Match", href: "/home", icon: Home },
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
    label: "Companions",
    description: "Safety-escrow companions (Demo)",
    href: "/companions",
    icon: Users,
  },
  {
    label: "Vouchers",
    description: "10% Demo date-plan partner passes",
    href: "/vouchers",
    icon: Ticket,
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
    label: "Profile Prompts",
    description: "Choose and edit your profile prompt",
    href: "/profile/prompts",
    icon: PencilLine,
  },
  {
    label: "Settings",
    description: "Notifications, help, about & legal",
    href: "/profile/settings",
    icon: SlidersHorizontal,
  },
];

function resolveActiveNav(
  pathname: string,
  explicit?: PrimaryNavKey
): PrimaryNavKey {
  if (pathname.startsWith("/feed")) {
    return "feed";
  }
  if (pathname.startsWith("/icebreakers") || pathname.startsWith("/games")) {
    return "icebreakers";
  }
  if (pathname.startsWith("/video-call") || pathname.startsWith("/chats/call")) {
    return "video-call";
  }
  if (pathname === "/privacy" || pathname.startsWith("/privacy/")) {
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

function resolveTopBarTitle(
  currentNav: PrimaryNavKey,
  topBarTitle?: string,
  title?: string
): string {
  if (topBarTitle) return topBarTitle;
  const match = [...DISCOVER_NAV_ITEMS, ...YOUR_SPACE_NAV_ITEMS].find(
    (item) => item.key === currentNav
  );
  if (match) return match.label;
  return title ?? "Home";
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
  topBarTitle,
  backHref,
  onBack,
  rightSlot,
  headerRightSlot,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  darkSurface = false,
  fixedViewport = false,
  desktopFitViewport = false,
  children,
}: AppShellV2Props) {
  const pathname = usePathname();
  const router = useRouter();
  const currentNav = resolveActiveNav(pathname, activeNav);
  const { isDiscoveryPaused: discoveryPaused } = useDiscoveryStatus();

  const [globalSearchDraft, setGlobalSearchDraft] = useState("");
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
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
    setMobileSearchOpen(false);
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

  const isLocalSearchControlled = typeof onSearchChange === "function";
  const effectiveSearchValue = isLocalSearchControlled
    ? searchValue ?? ""
    : globalSearchDraft;

  const handleSearchInputChange = (next: string) => {
    if (isLocalSearchControlled) {
      onSearchChange(next);
    } else {
      setGlobalSearchDraft(next);
    }
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocalSearchControlled) return;
    const trimmed = globalSearchDraft.trim();
    const target = trimmed
      ? `/explore?search=1&q=${encodeURIComponent(trimmed)}`
      : "/explore?search=1";
    router.push(target);
  };

  const handleMobileSearchTap = () => {
    if (isLocalSearchControlled) {
      setMobileSearchOpen((o) => !o);
      return;
    }
    router.push("/explore?search=1");
  };

  const resolvedTopBarTitle = resolveTopBarTitle(
    currentNav,
    topBarTitle,
    title
  );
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
        {/* Desktop (lg+) & Collapsed Tablet (md) Fixed Left Rail */}
        <aside
          aria-label="Primary navigation"
          className="hidden md:fixed md:inset-y-0 md:left-0 md:z-40 md:flex md:w-[76px] lg:w-[240px] md:flex-col md:justify-between md:overflow-y-auto border-r border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2.5 py-5 lg:px-4"
        >
          <div className="space-y-5">
            {/* Brand Logo */}
            <div className="flex items-center justify-center lg:justify-start lg:px-2">
              <Link
                href="/home"
                aria-label="Date² Home"
                className="inline-flex min-h-[44px] items-center rounded-[10px] px-1"
              >
                <Date2Logo
                  height={24}
                  inverted={logoInverted}
                  className="hidden lg:block"
                />
                <Date2Logo
                  height={16}
                  inverted={logoInverted}
                  className="block lg:hidden"
                />
              </Link>
            </div>

            {/* DISCOVER Section */}
            <div className="space-y-1.5">
              <p className="hidden px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)] lg:block">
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
                      className={`relative flex min-h-[44px] items-center justify-center gap-3 rounded-[10px] px-2.5 py-2 text-sm transition-colors lg:justify-between lg:px-3 ${
                        isActive
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)]"
                          : "font-medium text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)] hover:text-[var(--d2-ink)]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 ${
                            isActive ? "text-[var(--d2-ink-on-lime)]" : ""
                          }`}
                        />
                        <span className="hidden truncate lg:inline">
                          {item.label}
                        </span>
                      </span>
                      {showBadge && (
                        <span
                          className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-bold lg:inline-flex ${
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
                          className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--d2-blue)] lg:hidden"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* YOUR SPACE Section */}
            <div className="space-y-1.5 border-t border-[var(--d2-hairline)] pt-4">
              <p className="hidden px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)] lg:block">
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
                      className={`flex min-h-[44px] items-center justify-center gap-3 rounded-[10px] px-2.5 py-2 text-sm transition-colors lg:justify-start lg:px-3 ${
                        isActive
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)]"
                          : "font-medium text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)] hover:text-[var(--d2-ink)]"
                      }`}
                    >
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          isActive ? "text-[var(--d2-ink-on-lime)]" : ""
                        }`}
                      />
                      <span className="hidden truncate lg:inline">
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Rail Footer: Discovery Pause Notice + User Card */}
          <div className="mt-4 space-y-2.5 border-t border-[var(--d2-hairline)] pt-3">
            {discoveryPaused && (
              <Link
                href="/privacy"
                title="Discovery paused · Resume"
                aria-label="Discovery paused · Resume"
                className="flex min-h-[40px] items-center justify-center gap-2 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-2.5 py-1.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)] hover:opacity-90 lg:justify-start"
              >
                <PauseCircle className="h-4 w-4 shrink-0" />
                <span className="hidden truncate lg:inline">
                  Discovery paused
                </span>
              </Link>
            )}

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

        {/* Main Column */}
        <div
          className={`flex min-w-0 flex-1 flex-col md:pl-[76px] lg:pl-[240px] ${
            fixedViewport
              ? "h-[100dvh] overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"
              : desktopFitViewport
                ? "d2-shell-lg-fit min-h-[100dvh] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-6 lg:pb-0"
                : "min-h-[100dvh] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-8"
          }`}
        >
          {/* Sticky Top Bar */}
          <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--d2-hairline)] bg-[var(--d2-card)]">
            <div className="mx-auto flex min-h-[58px] w-full max-w-[1440px] min-w-0 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-8">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {(backHref || onBack) && (
                  <button
                    type="button"
                    onClick={handleBackClick}
                    aria-label="Go back"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-pale-lime)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                <Link
                  href="/home"
                  aria-label="Date² Home"
                  className="inline-flex min-h-[40px] shrink-0 items-center rounded-[10px] md:hidden"
                >
                  <Date2Logo height={20} inverted={logoInverted} />
                </Link>

                <span className="hidden truncate text-sm font-semibold text-[var(--d2-ink)] md:inline">
                  {resolvedTopBarTitle}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {rightSlot}

                {/* Desktop / Tablet Search Input */}
                <form
                  onSubmit={handleGlobalSearchSubmit}
                  className="hidden sm:flex sm:items-center"
                  role="search"
                >
                  <label htmlFor="d2-topbar-search" className="sr-only">
                    {searchPlaceholder ?? "Search"}
                  </label>
                  <div className="flex h-9 w-44 items-center gap-2 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-2.5 lg:w-56">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[var(--d2-muted)]" />
                    <input
                      id="d2-topbar-search"
                      type="search"
                      value={effectiveSearchValue}
                      onChange={(e) => handleSearchInputChange(e.target.value)}
                      placeholder={searchPlaceholder ?? "Search"}
                      className="min-w-0 flex-1 bg-transparent text-xs text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:outline-none"
                    />
                  </div>
                </form>

                {/* Mobile Search Button */}
                <button
                  type="button"
                  onClick={handleMobileSearchTap}
                  aria-label={searchPlaceholder ?? "Search"}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-pale-lime)] sm:hidden"
                >
                  <Search className="h-4 w-4" />
                </button>

                {/* Filters Link (always navigates to /discovery-preferences) */}
                <Link
                  href="/discovery-preferences"
                  aria-label="Filters"
                  className="inline-flex h-10 sm:h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2.5 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Filters</span>
                </Link>

                {/* Theme Toggle Button */}
                <button
                  type="button"
                  onClick={handleToggleDark}
                  aria-label={
                    isDarkTheme ? "Switch to light mode" : "Switch to dark mode"
                  }
                  title={isDarkTheme ? "Light mode" : "Dark mode"}
                  className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)] md:inline-flex"
                >
                  {isDarkTheme ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>

                {/* Mobile Account Trigger */}
                <div className="shrink-0 md:hidden">
                  <ProfileAccountMenu
                    theme="date2"
                    username={userMeta.username}
                    displayName={userMeta.displayName}
                    age={userMeta.age}
                    sublabel={userMeta.sublabel}
                    isDark={isDarkTheme}
                    onThemeChange={setIsDarkTheme}
                  />
                </div>
              </div>
            </div>

            {/* Expandable Mobile Search Row when active on Home / Explore / Chats */}
            {mobileSearchOpen && isLocalSearchControlled && (
              <div className="border-t border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 py-2 sm:hidden">
                <div className="flex items-center gap-2 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 py-1.5">
                  <Search className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
                  <input
                    type="search"
                    autoFocus
                    value={effectiveSearchValue}
                    onChange={(e) => handleSearchInputChange(e.target.value)}
                    placeholder={searchPlaceholder ?? "Search"}
                    className="min-w-0 flex-1 bg-transparent text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:outline-none"
                  />
                  {effectiveSearchValue && (
                    <button
                      type="button"
                      onClick={() => handleSearchInputChange("")}
                      aria-label="Clear search"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--d2-muted)] hover:bg-[var(--d2-card)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </header>

          {/* Main Page Container */}
          <main
            className={`mx-auto w-full max-w-[1440px] min-w-0 flex-1 px-3 sm:px-5 lg:px-8 ${
              fixedViewport
                ? "flex min-h-0 flex-col overflow-hidden py-3 sm:py-4"
                : desktopFitViewport
                  ? "d2-main-lg-fit py-4 sm:py-5"
                  : "py-5 sm:py-6"
            }`}
          >
            <div className="mb-3 shrink-0 empty:hidden">
              <SafetyHudWidget />
            </div>
            {(eyebrow || title || subtitle) && (
              <div className="mb-5 flex min-w-0 shrink-0 flex-wrap items-end justify-between gap-3">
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
                {headerRightSlot && (
                  <div className="shrink-0">{headerRightSlot}</div>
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
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
