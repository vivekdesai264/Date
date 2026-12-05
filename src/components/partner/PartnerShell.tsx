"use client";

<<<<<<< HEAD
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BarChart3,
  Bell,
  HelpCircle,
  LayoutDashboard,
  Lock,
  LogOut,
  MoreHorizontal,
  QrCode,
  Receipt,
  Search,
  Settings,
=======
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Coffee,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  Search,
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  Store,
  X,
} from "lucide-react";
import {
<<<<<<< HEAD
  PORTAL_CITIES,
  usePortalSession,
  type PortalCity,
} from "@/portals/guards/PortalSessionContext";
import { ROLE_META } from "@/portals/auth/roles";
import {
  getPartnerMonthlyStatements,
  getPartnerVenues,
  getRedemptionHistory,
} from "@/portals/services/partnerService";
import { PartnerBrandMark } from "./PartnerPrimitives";
import {
  readPartnerNotifications,
  writePartnerNotifications,
  type PartnerNotificationItem,
} from "./partnerStorage";

interface PartnerNavLink {
  key: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const OWNER_PRIMARY_NAV: readonly PartnerNavLink[] = [
  { key: "dashboard", label: "Dashboard", href: "/partner/dashboard", icon: LayoutDashboard },
  { key: "venue", label: "Venue Studio", href: "/partner/venue", icon: Store },
  { key: "validator", label: "Validator", href: "/partner/validator", icon: QrCode },
  { key: "statements", label: "Statements", href: "/partner/statements", icon: Receipt },
  { key: "analytics", label: "ROI Analytics", href: "/partner/analytics", icon: BarChart3 },
];

const OWNER_MOBILE_TABS: readonly PartnerNavLink[] = [
  { key: "dashboard", label: "Dashboard", href: "/partner/dashboard", icon: LayoutDashboard },
  { key: "validator", label: "Validator", href: "/partner/validator", icon: QrCode },
  { key: "statements", label: "Statements", href: "/partner/statements", icon: Receipt },
  { key: "more", label: "More", href: "/partner/more", icon: MoreHorizontal },
];

const OWNER_UTILITY_NAV: readonly PartnerNavLink[] = [
  { key: "settings", label: "Settings", href: "/partner/settings", icon: Settings },
  { key: "privacy", label: "Privacy", href: "/partner/privacy", icon: Lock },
  { key: "help", label: "Help", href: "/partner/help", icon: HelpCircle },
];

const STAFF_NAV: readonly PartnerNavLink[] = [
  { key: "validator", label: "Validator", href: "/partner/validator", icon: QrCode },
];

function PartnerCityUrlSync({
  cityFilter,
  setCityFilter,
}: {
  cityFilter: PortalCity;
  setCityFilter: (city: PortalCity) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const cityParam = searchParams.get("city");
    if (
      cityParam &&
      (PORTAL_CITIES as readonly string[]).includes(cityParam) &&
      cityParam !== cityFilter
    ) {
      setCityFilter(cityParam as PortalCity);
    }
  }, [searchParams, cityFilter, setCityFilter]);
  return null;
}

export function PartnerShell({
  eyebrow = "PARTNER STUDIO",
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, effectiveRole, cityFilter, setCityFilter } =
    usePortalSession();

  const isStaff = effectiveRole === "PARTNER_STAFF";
  const primaryNav = isStaff ? STAFF_NAV : OWNER_PRIMARY_NAV;
  const mobileTabs = isStaff ? STAFF_NAV : OWNER_MOBILE_TABS;
  const roleMeta = ROLE_META[effectiveRole];

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<PartnerNotificationItem[]>([]);
  const [menuOpen, setMenuOpen] = useState(false);

  const paletteInputRef = useRef<HTMLInputElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNotifications(readPartnerNotifications());
  }, [pathname]);

  const handleCityChange = (nextCity: PortalCity) => {
    setCityFilter(nextCity);
    const params =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : new URLSearchParams();
    if (nextCity === "ALL") {
      params.delete("city");
    } else {
      params.set("city", nextCity);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  // Global Ctrl/Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      setTimeout(() => paletteInputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => {
    const updated = writePartnerNotifications(
      notifications.map((n) => ({ ...n, read: true }))
    );
    setNotifications(updated);
  };

  const markSingleRead = (id: string) => {
    const updated = writePartnerNotifications(
      notifications.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setNotifications(updated);
  };

  const handleLogout = async () => {
    await fetch("/api/portal/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: "partner" }),
    });
    router.replace("/partner/login");
    router.refresh();
  };

  // Role-scoped search items (routes + allowed domain records)
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const items: { id: string; label: string; meta: string; href: string }[] = [];

    const allowedPages = isStaff
      ? [...STAFF_NAV]
      : [...OWNER_PRIMARY_NAV, ...OWNER_UTILITY_NAV];
    for (const nav of allowedPages) {
      items.push({
        id: `nav-${nav.key}`,
        label: nav.label,
        meta: "Page",
        href: nav.href,
      });
    }

    if (!isStaff) {
      const venues = getPartnerVenues(session);
      for (const v of venues) {
        items.push({
          id: `ven-${v.venueId}`,
          label: `${v.name} · ${v.neighborhood}`,
          meta: `Venue · ${v.city}`,
          href: "/partner/venue",
        });
      }
      const stmts = getPartnerMonthlyStatements(session);
      for (const s of stmts) {
        items.push({
          id: `stmt-${s.month}`,
          label: `Statement ${s.month} · ₹${s.commissionOwedInr.toLocaleString("en-IN")}`,
          meta: s.payoutStatus,
          href: "/partner/statements",
        });
      }
    }

    const redemptions = getRedemptionHistory(session);
    for (const r of redemptions) {
      items.push({
        id: `red-${r.id}`,
        label: `${r.code} (${r.bookingRef})`,
        meta: `Voucher · ${r.venueName}`,
        href: "/partner/validator",
      });
    }

    if (!q) return items.slice(0, 8);
    return items
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) || i.meta.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [isStaff, searchQuery, session]);

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--pt-white)] text-[var(--pt-ink)]">
      <Suspense fallback={null}>
        <PartnerCityUrlSync
          cityFilter={cityFilter}
          setCityFilter={setCityFilter}
        />
      </Suspense>
      {/* Desktop Pinned Left Sidebar (lg+) */}
      <aside
        aria-label="Partner primary navigation"
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:w-[240px] lg:flex-col lg:justify-between lg:overflow-y-auto border-r border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 py-5"
      >
        <div className="space-y-5">
          <Link
            href={roleMeta.homePath}
            className="inline-flex min-h-[48px] items-center rounded-[12px] px-1.5"
          >
            <PartnerBrandMark />
          </Link>

          <nav className="space-y-1">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`flex min-h-[48px] items-center gap-3 rounded-full px-4 py-2 text-sm transition-colors ${
                    active
                      ? "bg-[var(--pt-lime)] font-bold text-[var(--pt-ink)]"
                      : "font-semibold text-[var(--pt-muted)] hover:bg-[var(--pt-sage)] hover:text-[var(--pt-ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {!isStaff && (
            <div className="border-t border-[var(--pt-line)] pt-4">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
                Studio Account
              </p>
              <nav className="mt-2 space-y-1">
                {OWNER_UTILITY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      className={`flex min-h-[44px] items-center gap-3 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[var(--pt-lime)] font-bold text-[var(--pt-ink)]"
                          : "text-[var(--pt-muted)] hover:bg-[var(--pt-sage)] hover:text-[var(--pt-ink)]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>

        <div className="border-t border-[var(--pt-line)] pt-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[12px] px-3 text-sm font-semibold text-[var(--pt-muted)] hover:bg-[var(--pt-sage)] hover:text-[var(--pt-ink)]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col pb-24 lg:pb-8 lg:pl-[240px]">
        {/* Sticky Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--pt-line)] bg-[var(--pt-white)]">
          <div className="mx-auto flex min-w-0 max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Link
                href={roleMeta.homePath}
                className="inline-flex min-h-[40px] shrink-0 items-center lg:hidden"
              >
                <PartnerBrandMark compact />
              </Link>
              <div className="hidden min-w-0 lg:block">
                <span className="block h-1 w-8 rounded-full bg-[var(--pt-lime)]" />
                <p className="mt-1 truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
                  {eyebrow}
=======
  PARTNER_ROLE_LABELS,
  canAccessPartnerRoute,
  clearPartnerSessionCookies,
  readPartnerRoleFromCookie,
  type PartnerRole,
} from "@/lib/roles";
import {
  DEFAULT_PARTNER_PROFILE,
  readPartnerVenueProfile,
} from "@/services/partner";

const PARTNER_NAV = [
  { href: "/partner/validator", label: "Voucher Validator", icon: QrCode },
  { href: "/partner/statements", label: "Commission Ledger", icon: Receipt },
  { href: "/partner/onboarding", label: "Venue Profile", icon: Store },
] as const;

export function PartnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [venueName, setVenueName] = useState(DEFAULT_PARTNER_PROFILE.venueName);
  const [role, setRole] = useState<PartnerRole>("PARTNER_STAFF");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setVenueName(readPartnerVenueProfile().venueName);
    setRole(readPartnerRoleFromCookie());
  }, [pathname]);

  if (pathname === "/partner/login") {
    return <>{children}</>;
  }

  const handleSignOut = () => {
    clearPartnerSessionCookies();
    router.replace("/partner/login");
  };

  const visibleNav = PARTNER_NAV.filter(({ href }) =>
    canAccessPartnerRoute(role, href)
  );

  const navContent = (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="px-2 py-1 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white flex items-center justify-center shrink-0">
            <Coffee className="w-4 h-4" />
          </span>
          <span className="text-base font-medium tracking-tight text-slate-900">
            date² Partner
          </span>
        </div>

        <nav className="mt-6 space-y-1">
          <p className="px-3 text-xs font-medium text-slate-400">
            {PARTNER_ROLE_LABELS[role]}
          </p>
          {visibleNav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${active
                  ? "bg-[#EFEBF5] text-[#165CE0]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        className="min-h-[44px] px-4 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-rose-100/70 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-[240px] md:shrink-0 md:flex-col md:sticky md:top-0 md:h-dvh border-r border-slate-200/80 bg-white p-4">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/35 flex">
          <div className="w-[268px] bg-white h-full p-4 shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close partner menu"
                className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navContent}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open partner navigation"
              className="md:hidden w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-sm hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search bookings or codes..."
                className="w-full min-h-[40px] pl-10 pr-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#165CE0]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>

            <div className="flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 max-w-[230px]">
              <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium flex items-center justify-center shrink-0">
                {role === "PARTNER_OWNER" ? "OWN" : "FOH"}
              </span>
              <div className="hidden sm:block leading-tight min-w-0">
                <p className="text-xs font-medium text-slate-900 truncate">
                  {PARTNER_ROLE_LABELS[role]}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {venueName}
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                </p>
              </div>
            </div>

<<<<<<< HEAD
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search partner portal (Ctrl+K)"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-xs font-semibold text-[var(--pt-muted)] hover:bg-[var(--pt-sage)] hover:text-[var(--pt-ink)]"
              >
                <Search className="h-4 w-4 shrink-0 text-[var(--pt-ink)]" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden rounded border border-[var(--pt-line)] bg-[var(--pt-sage)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--pt-ink)] md:inline">
                  Ctrl K
                </kbd>
              </button>

              {!isStaff && (
                <select
                  aria-label="Filter partner views by city"
                  value={cityFilter}
                  onChange={(e) => handleCityChange(e.target.value as PortalCity)}
                  className="min-h-[44px] shrink-0 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-2.5 text-xs font-semibold text-[var(--pt-ink)] sm:px-3"
                >
                  {PORTAL_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city === "ALL" ? "All Cities" : city}
                    </option>
                  ))}
                </select>
              )}

              {/* Notifications Dropdown */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Partner notifications"
                  className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] text-[var(--pt-ink)] hover:bg-[var(--pt-sage)]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--pt-magenta)] px-1 text-[10px] font-bold text-[var(--pt-white)]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 top-13 z-50 w-80 max-w-[calc(100vw-1.5rem)] space-y-3 rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-4 shadow-lg">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--pt-ink)]">
                        Notifications
                      </p>
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-xs font-semibold text-[var(--pt-blue)] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>

                    {(["today", "earlier"] as const).map((bucket) => {
                      const group = notifications.filter(
                        (n) => n.bucket === bucket
                      );
                      if (group.length === 0) return null;
                      return (
                        <div key={bucket} className="space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
                            {bucket === "today" ? "Today" : "Earlier"}
                          </p>
                          {group.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                markSingleRead(item.id);
                                setNotifOpen(false);
                                if (item.href && !isStaff) {
                                  router.push(item.href);
                                }
                              }}
                              className={`block w-full rounded-[12px] border p-2.5 text-left text-xs transition-colors ${
                                item.read
                                  ? "border-[var(--pt-line)] bg-[var(--pt-white)]"
                                  : "border-[var(--pt-ink)] bg-[var(--pt-lime-soft)]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[var(--pt-ink)]">
                                  {item.title}
                                </span>
                                <span className="shrink-0 text-[10px] text-[var(--pt-muted)]">
                                  {item.timeLabel}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[var(--pt-muted)]">
                                {item.detail}
                              </p>
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Account Menu */}
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-[var(--pt-line)] bg-[var(--pt-sage)] px-3 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
                >
                  <span className="max-w-[92px] truncate sm:max-w-[140px]">
                    {roleMeta.shortLabel}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-13 z-50 w-56 space-y-1 rounded-[18px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-2.5 shadow-lg">
                    <div className="border-b border-[var(--pt-line)] px-2 pb-2">
                      <p className="text-xs font-bold text-[var(--pt-ink)]">
                        {roleMeta.label}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--pt-muted)]">
                        {session.userId}
                      </p>
                    </div>
                    {!isStaff &&
                      OWNER_UTILITY_NAV.map((item) => (
                        <Link
                          key={item.key}
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2 rounded-[10px] px-3 text-xs font-semibold text-[var(--pt-ink)] hover:bg-[var(--pt-sage)]"
                        >
                          <item.icon className="h-4 w-4 text-[var(--pt-muted)]" />
                          <span>{item.label}</span>
                        </Link>
                      ))}
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-3 text-left text-xs font-semibold text-[var(--pt-danger)] hover:bg-[var(--pt-danger-soft)]"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto w-full min-w-0 max-w-5xl flex-1 space-y-6 px-3.5 py-5 sm:px-6 sm:py-6">
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-[var(--pt-magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)] lg:hidden">
              {eyebrow}
            </span>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--pt-ink)] sm:text-[28px]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-sm text-[var(--pt-muted)]">{subtitle}</p>
            )}
          </div>

=======
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
          {children}
        </main>
      </div>

<<<<<<< HEAD
      {/* Mobile / Tablet Bottom Tab Bar (< lg) */}
      <nav
        aria-label="Partner mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pt-line)] bg-[var(--pt-white)] px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.key === "more" &&
                (pathname.startsWith("/partner/venue") ||
                  pathname.startsWith("/partner/analytics") ||
                  pathname.startsWith("/partner/settings") ||
                  pathname.startsWith("/partner/privacy") ||
                  pathname.startsWith("/partner/help")));
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`flex min-h-[48px] min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-[12px] px-2 py-1 text-[11px] transition-colors ${
                  active
                    ? "font-bold text-[var(--pt-ink)]"
                    : "font-semibold text-[var(--pt-muted)]"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3.5 py-1 transition-colors ${
                    active ? "bg-[var(--pt-lime)] text-[var(--pt-ink)]" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.label}</span>
=======
      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 bg-white px-2 py-1.5">
        <div
          className={`max-w-md mx-auto grid gap-1 ${visibleNav.length === 1 ? "grid-cols-1" : "grid-cols-3"
            }`}
        >
          {visibleNav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${active ? "text-[#165CE0]" : "text-slate-500"
                  }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[110px]">
                  {label.split(" ")[0]}
                </span>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
              </Link>
            );
          })}
        </div>
      </nav>
<<<<<<< HEAD

      {/* Role-Scoped Command Palette (Ctrl/Cmd+K) */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Partner quick search"
          onClick={() => setPaletteOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--pt-scrim)] p-4 pt-16 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg overflow-hidden rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-[var(--pt-line)] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--pt-muted)]" />
              <input
                ref={paletteInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isStaff
                    ? "Search voucher codes or validator..."
                    : "Search pages, venues, vouchers, or statements..."
                }
                className="min-h-[40px] flex-1 bg-transparent text-sm text-[var(--pt-ink)] placeholder:text-[var(--pt-muted)] focus:outline-none"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => setPaletteOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--pt-sage)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {searchResults.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[var(--pt-muted)]">
                  No matching pages or records for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                searchResults.map((res) => (
                  <Link
                    key={res.id}
                    href={res.href}
                    onClick={() => {
                      setPaletteOpen(false);
                      setSearchQuery("");
                    }}
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-xs hover:bg-[var(--pt-sage)]"
                  >
                    <span className="truncate font-semibold text-[var(--pt-ink)]">
                      {res.label}
                    </span>
                    <span className="shrink-0 rounded-full bg-[var(--pt-sage)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--pt-muted)]">
                      {res.meta}
                    </span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
=======
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
    </div>
  );
}
