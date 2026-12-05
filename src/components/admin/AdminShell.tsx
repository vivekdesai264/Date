"use client";

<<<<<<< HEAD
import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Command,
  Crown,
  Database,
  FileSpreadsheet,
  HelpCircle,
  KeyRound,
  Keyboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Settings,
  Shield,
  Siren,
  Sparkles,
  Store,
  Tags,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import { ADMIN_ROLES, ROLE_META, type Role } from "@/portals/auth/roles";
import {
  getEffectiveRole,
  getNavItemsForRole,
  hasPermission,
  isReadOnlySession,
  type RoutePolicy,
} from "@/portals/auth/permissions";
import {
  PORTAL_CITIES,
  usePortalSession,
  type PortalCity,
} from "@/portals/guards/PortalSessionContext";
import { recordRoleSwitchAudit } from "@/portals/services/auditService";
import { getKycQueue } from "@/portals/services/kycService";
import { getModerationIncidents } from "@/portals/services/moderationService";
import { getFinanceLedger } from "@/portals/services/financeService";
import { getSosBookings } from "@/portals/services/sosService";
import { getTaxonomyState } from "@/portals/services/taxonomyService";
import { AdminShortcutsSheet } from "./AdminPrimitives";
import {
  readAdminNotifications,
  writeAdminNotifications,
  type AdminNotificationItem,
} from "./adminStorage";

function renderNavIcon(iconKey: RoutePolicy["iconKey"], path: string) {
  if (path === "/admin/settings") return <Settings className="h-4 w-4 shrink-0" />;
  if (path === "/admin/privacy") return <Shield className="h-4 w-4 shrink-0" />;
  if (path === "/admin/help") return <HelpCircle className="h-4 w-4 shrink-0" />;
  if (path === "/admin/super/partners") return <Building2 className="h-4 w-4 shrink-0" />;
  switch (iconKey) {
    case "shield":
      return <Shield className="h-4 w-4 shrink-0" />;
    case "crown":
      return <Crown className="h-4 w-4 shrink-0" />;
    case "database":
      return <Database className="h-4 w-4 shrink-0" />;
    case "keyRound":
      return <KeyRound className="h-4 w-4 shrink-0" />;
    case "scrollText":
      return <FileSpreadsheet className="h-4 w-4 shrink-0" />;
    case "userCheck":
      return <UserCheck className="h-4 w-4 shrink-0" />;
    case "siren":
      return <Siren className="h-4 w-4 shrink-0" />;
    case "tags":
      return <Tags className="h-4 w-4 shrink-0" />;
    case "wallet":
      return <Wallet className="h-4 w-4 shrink-0" />;
    case "barChart":
      return <BarChart3 className="h-4 w-4 shrink-0" />;
    case "qr":
    case "receipt":
    case "store":
    default:
      return <Store className="h-4 w-4 shrink-0" />;
  }
}

function AdminCityUrlSync() {
  const searchParams = useSearchParams();
  const { cityFilter, setCityFilter } = usePortalSession();
  const didInitRef = useRef(false);

  useEffect(() => {
    const paramCity = searchParams.get("city");
    if (
      paramCity &&
      (PORTAL_CITIES as readonly string[]).includes(paramCity) &&
      paramCity !== cityFilter
    ) {
      setCityFilter(paramCity as PortalCity);
    }
    didInitRef.current = true;
  }, [searchParams, cityFilter, setCityFilter]);

  return null;
}

interface CommandEntry {
  id: string;
  group: "Pages" | "Records";
  title: string;
  subtitle: string;
  href: string;
}

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, setSession, cityFilter, setCityFilter } = usePortalSession();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<Role>("MODERATOR");
  const [switchPassword, setSwitchPassword] = useState("");
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switchBusy, setSwitchBusy] = useState(false);

  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);

  useEffect(() => {
    setNotifications(readAdminNotifications());
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setAccountOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (document.activeElement?.tagName ?? "").toLowerCase();
        if (tag !== "input" && tag !== "textarea" && tag !== "select") {
          e.preventDefault();
          setShortcutsOpen((prev) => !prev);
        }
      }
      if (e.key === "Escape") {
        setCommandOpen(false);
        setShortcutsOpen(false);
        setNotifOpen(false);
        setAccountOpen(false);
        setMobileNavOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const effectiveRole = session ? getEffectiveRole(session) : "SUPER_ADMIN";
  const effectiveMeta = ROLE_META[effectiveRole];
  const readOnly = isReadOnlySession(session);
  const isSuperOrigin =
    session?.role === "SUPER_ADMIN" || session?.originRole === "SUPER_ADMIN";

  const navItems = useMemo(() => {
    const all = getNavItemsForRole(effectiveRole);
    return {
      ops: all.filter((i) => i.navGroup === "admin"),
      account: all.filter((i) => i.navGroup === "admin_account"),
    };
  }, [effectiveRole]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const commandEntries = useMemo<CommandEntry[]>(() => {
    const entries: CommandEntry[] = [];
    for (const item of [...navItems.ops, ...navItems.account]) {
      entries.push({
        id: `route:${item.path}`,
        group: "Pages",
        title: item.label,
        subtitle: item.module,
        href: item.path,
      });
    }
    if (!session) return entries;

    try {
      if (hasPermission(effectiveRole, "kyc:read")) {
        for (const item of getKycQueue(session).slice(0, 6)) {
          entries.push({
            id: `kyc:${item.id}`,
            group: "Records",
            title: `${item.id} · ${item.initials} (${item.userRef})`,
            subtitle: `KYC ${item.status} · ${item.city} · OCR ${Math.round(item.ocrConfidence * 100)}%`,
            href: "/admin/kyc",
          });
        }
      }
      if (hasPermission(effectiveRole, "moderation:read")) {
        for (const inc of getModerationIncidents(session).slice(0, 6)) {
          entries.push({
            id: `mod:${inc.id}`,
            group: "Records",
            title: `${inc.violationRef} · ${inc.userRef}`,
            subtitle: `${inc.triggerSource} · ${inc.city} · ${inc.appealStatus}`,
            href: `/admin/moderation?tab=${encodeURIComponent(inc.appealStatus === "pending_appeal" ? "appeals" : "all")}`,
          });
        }
      }
      if (hasPermission(effectiveRole, "finance:read")) {
        for (const pair of getFinanceLedger(session).slice(0, 6)) {
          entries.push({
            id: `fin:${pair.txId}`,
            group: "Records",
            title: `${pair.txId} · ₹${pair.amountInr}`,
            subtitle: `${pair.stream} · ${pair.city} · ${pair.settlementStatus}`,
            href: "/admin/finance",
          });
        }
      }
      if (hasPermission(effectiveRole, "sos:read")) {
        for (const marker of getSosBookings(session).slice(0, 5)) {
          entries.push({
            id: `sos:${marker.bookingId}`,
            group: "Records",
            title: `${marker.bookingId} · ${marker.venueName}`,
            subtitle: `SOS ${marker.checkInStatus} · ${marker.city} · ${marker.userRef}`,
            href: "/admin/sos",
          });
        }
      }
      if (hasPermission(effectiveRole, "taxonomy:read")) {
        const tax = getTaxonomyState(session);
        for (const t of tax.live.slice(0, 6)) {
          entries.push({
            id: `tax:${t.id}`,
            group: "Records",
            title: `${t.labelEn} (${t.labelHi})`,
            subtitle: `Taxonomy ${t.group} · ${t.active ? "Active" : "Paused"}`,
            href: "/admin/taxonomy",
          });
        }
      }
    } catch {
      // Safe fallback when command palette reads before session settles
    }
    return entries;
  }, [navItems, session, effectiveRole]);

  const filteredCommands = useMemo(() => {
    const q = commandQuery.trim().toLowerCase();
    if (!q) return commandEntries.slice(0, 12);
    return commandEntries
      .filter(
        (entry) =>
          entry.title.toLowerCase().includes(q) ||
          entry.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [commandEntries, commandQuery]);

  function handleCityChange(nextCity: PortalCity) {
    setCityFilter(nextCity);
    const params = new URLSearchParams(window.location.search);
    if (nextCity === "ALL") {
      params.delete("city");
    } else {
      params.set("city", nextCity);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function markNotificationRead(id: string) {
    const next = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(next);
    writeAdminNotifications(next);
  }

  function markAllNotificationsRead() {
    const next = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(next);
    writeAdminNotifications(next);
  }

  async function handleLogout() {
    await fetch("/api/portal/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: "admin" }),
    });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleSwitchRole(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSwitchBusy(true);
    setSwitchError(null);
    try {
      const res = await fetch("/api/portal/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: switchTarget,
          password: switchPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSwitchError(data.error ?? "Role verification failed.");
        setSwitchBusy(false);
        return;
      }
      recordRoleSwitchAudit(session, switchTarget);
      setSession(data.session);
      setSwitchOpen(false);
      setSwitchPassword("");
      setSwitchBusy(false);
      router.push(data.redirectTo ?? ROLE_META[switchTarget].homePath);
      router.refresh();
    } catch {
      setSwitchError("Unable to verify switch-role credentials.");
      setSwitchBusy(false);
    }
  }

  const todayNotifs = notifications.filter((n) => n.bucket === "today");
  const earlierNotifs = notifications.filter((n) => n.bucket === "earlier");

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[var(--a-surface)] text-[var(--a-text)]">
      <div className="flex h-14 items-center justify-between border-b border-[var(--a-line)] px-4">
        <Link
          href={effectiveMeta.homePath}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--a-ink)] text-sm font-bold text-[var(--a-on-ink)]">
            d²
          </span>
          {!sidebarCollapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--a-ink)]">
                date² Console
              </p>
              <p className="truncate text-[11px] font-medium text-[var(--a-text-2)]">
                {effectiveMeta.shortLabel}
              </p>
            </div>
          ) : null}
        </Link>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--a-line)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] lg:inline-flex"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {!sidebarCollapsed ? (
            <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--a-text-2)]">
              Operations
            </p>
          ) : null}
          {navItems.ops.map((item) => {
            const active =
              pathname === item.path || pathname.startsWith(`${item.path}/`);
            const targetHref =
              cityFilter !== "ALL"
                ? `${item.path}?city=${encodeURIComponent(cityFilter)}`
                : item.path;
            return (
              <Link
                key={item.path}
                href={targetHref}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "border-l-[3px] border-[var(--a-aqua)] bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                    : "text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
                }`}
              >
                {renderNavIcon(item.iconKey, item.path)}
                {!sidebarCollapsed ? (
                  <span className="truncate">{item.label}</span>
                ) : null}
              </Link>
            );
          })}
        </div>

        <div className="mt-6 space-y-1 border-t border-[var(--a-line)] pt-4">
          {!sidebarCollapsed ? (
            <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--a-text-2)]">
              Account & Governance
            </p>
          ) : null}
          {navItems.account.map((item) => {
            const active = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "border-l-[3px] border-[var(--a-aqua)] bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                    : "text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
                }`}
              >
                {renderNavIcon(item.iconKey, item.path)}
                {!sidebarCollapsed ? (
                  <span className="truncate">{item.label}</span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[var(--a-line)] p-3">
        {isSuperOrigin && !sidebarCollapsed ? (
          <button
            type="button"
            onClick={() => {
              setSwitchTarget(
                effectiveRole === "SUPER_ADMIN" ? "MODERATOR" : "SUPER_ADMIN"
              );
              setSwitchOpen(true);
            }}
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Switch Acting Role
          </button>
        ) : null}
        <button
          type="button"
          onClick={handleLogout}
          title={sidebarCollapsed ? "Sign out" : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 py-2 text-xs font-medium text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!sidebarCollapsed ? <span>Sign out</span> : null}
=======
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Landmark,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  Siren,
  Tags,
  X,
} from "lucide-react";
import {
  ADMIN_ROLE_LABELS,
  canAccessAdminRoute,
  clearAdminSessionCookies,
  readAdminOperatorFromCookie,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import { resetAdminMockStore } from "@/services/admin";

const NAV_GROUPS = [
  {
    group: "Operations",
    items: [
      { href: "/admin/taxonomy", label: "Taxonomy", icon: Tags },
      { href: "/admin/finance", label: "Finance", icon: Landmark },
    ],
  },
  {
    group: "Safety & Compliance",
    items: [
      { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
      { href: "/admin/kyc", label: "KYC Queue", icon: FileCheck2 },
      { href: "/admin/sos", label: "SOS Dispatch", icon: Siren },
    ],
  },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [operatorEmail, setOperatorEmail] = useState("operator@date2.app");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    setOperatorEmail(readAdminOperatorFromCookie());
  }, [pathname]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleLogout = () => {
    clearAdminSessionCookies();
    router.replace("/admin/login");
  };

  const handleResetDemo = () => {
    resetAdminMockStore();
    window.location.reload();
  };

  const renderNav = (isCollapsed: boolean) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white font-semibold text-sm flex items-center justify-center shrink-0">
              d²
            </span>
            {!isCollapsed && (
              <span className="text-base font-medium tracking-tight text-slate-900 truncate">
                date² Console
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:flex w-8 h-8 rounded-lg border border-slate-200/80 text-slate-500 hover:bg-slate-50 items-center justify-center cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="mt-6 space-y-5">
          {NAV_GROUPS.map((section) => {
            const visibleItems = section.items.filter(({ href }) =>
              canAccessAdminRoute(role, href)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.group} className="space-y-1">
                {!isCollapsed && (
                  <p className="px-3 text-xs font-medium text-slate-400">
                    {section.group}
                  </p>
                )}
                {visibleItems.map(({ href, label, icon: Icon }) => {
                  const active =
                    pathname === href || pathname.startsWith(`${href}/`);

                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      title={label}
                      className={`min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#EFEBF5] text-[#165CE0]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!isCollapsed && <span>{label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-slate-200/80">
        <button
          type="button"
          onClick={handleResetDemo}
          className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-600 text-xs font-medium flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {isCollapsed ? "↺" : "Reset demo data"}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[44px] px-3 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium flex items-center justify-center gap-2 hover:bg-rose-100/70 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Log out</span>}
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
        </button>
      </div>
    </div>
  );

  return (
<<<<<<< HEAD
    <div
      data-portal="true"
      data-admin-theme=""
      className="min-h-[100dvh] bg-[var(--a-canvas)] text-[var(--a-text)]"
    >
      <Suspense fallback={null}>
        <AdminCityUrlSync />
      </Suspense>

      <div className="flex min-h-[100dvh]">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden shrink-0 border-r border-[var(--a-line)] bg-[var(--a-surface)] transition-[width] duration-150 lg:block ${
            sidebarCollapsed ? "w-[72px]" : "w-[240px]"
          }`}
        >
          <div className="sticky top-0 h-[100dvh]">{SidebarContent}</div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[var(--a-scrim)]"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 h-full w-[264px] border-r border-[var(--a-line)] bg-[var(--a-surface)]">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileNavOpen(false)}
                className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)]"
              >
                <X className="h-4 w-4" />
              </button>
              {SidebarContent}
            </aside>
          </div>
        ) : null}

        {/* Main Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--a-line)] bg-[var(--a-surface)] px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Open navigation"
                onClick={() => setMobileNavOpen(true)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-ink)] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold text-[var(--a-ink)] sm:text-base">
                  {title}
                </h1>
                {subtitle ? (
                  <p className="hidden truncate text-xs text-[var(--a-text-2)] sm:block">
                    {subtitle}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* City Filter */}
              <div className="hidden items-center gap-1.5 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1.5 sm:flex">
                <MapPin className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
                <label className="sr-only" htmlFor="admin-city-select">
                  City scope
                </label>
                <select
                  id="admin-city-select"
                  value={cityFilter}
                  onChange={(e) => handleCityChange(e.target.value as PortalCity)}
                  className="bg-transparent text-xs font-medium text-[var(--a-ink)] focus:outline-none"
                >
                  {PORTAL_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c === "ALL" ? "All Cities" : c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 text-xs font-medium text-[var(--a-text-2)] hover:border-[var(--a-sky)] hover:text-[var(--a-ink)]"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Jump to page or record</span>
                <kbd className="hidden rounded border border-[var(--a-line)] bg-[var(--a-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--a-text-2)] md:inline">
                  Ctrl K
                </kbd>
              </button>

              {/* Shortcuts Trigger */}
              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="hidden h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)] sm:inline-flex"
              >
                <Keyboard className="h-4 w-4" />
              </button>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((o) => !o);
                    setAccountOpen(false);
                  }}
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--a-neg)] px-1 text-[10px] font-bold text-[var(--a-on-ink)]">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>

                {notifOpen ? (
                  <div className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-lg sm:w-96">
                    <div className="flex items-center justify-between border-b border-[var(--a-line)] px-4 py-3">
                      <div>
                        <p className="text-xs font-semibold text-[var(--a-ink)]">
                          Operational Notifications
                        </p>
                        <p className="text-[11px] text-[var(--a-text-2)]">
                          {unreadCount} unread across active queues
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--a-pos)] hover:underline"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--a-line)]">
                      {[
                        { label: "Today", items: todayNotifs },
                        { label: "Earlier", items: earlierNotifs },
                      ].map(
                        (group) =>
                          group.items.length > 0 && (
                            <div key={group.label}>
                              <p className="bg-[var(--a-canvas)] px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--a-text-2)]">
                                {group.label}
                              </p>
                              {group.items.map((n) => (
                                <div
                                  key={n.id}
                                  className={`px-4 py-2.5 text-xs ${
                                    n.read ? "bg-[var(--a-surface)]" : "bg-[var(--a-tint-2)]"
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <Link
                                      href={n.href ?? effectiveMeta.homePath}
                                      onClick={() => {
                                        markNotificationRead(n.id);
                                        setNotifOpen(false);
                                      }}
                                      className="font-semibold text-[var(--a-ink)] hover:underline"
                                    >
                                      {n.title}
                                    </Link>
                                    {!n.read ? (
                                      <button
                                        type="button"
                                        onClick={() => markNotificationRead(n.id)}
                                        className="shrink-0 text-[10px] font-medium text-[var(--a-text-2)] hover:text-[var(--a-ink)]"
                                      >
                                        Read
                                      </button>
                                    ) : null}
                                  </div>
                                  <p className="mt-0.5 text-[11px] text-[var(--a-text-2)]">
                                    {n.detail}
                                  </p>
                                  <p className="mt-1 text-[10px] text-[var(--a-text-2)]">
                                    {n.timeLabel}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Account Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen((o) => !o);
                    setNotifOpen(false);
                  }}
                  className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 text-xs font-medium text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--a-tint)] text-[11px] font-bold text-[var(--a-ink)]">
                    {(session?.displayName ?? effectiveMeta.shortLabel)
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                  <span className="hidden max-w-[110px] truncate md:inline">
                    {session?.displayName ?? effectiveMeta.shortLabel}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
                </button>

                {accountOpen ? (
                  <div className="absolute right-0 mt-2 w-60 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] py-1.5 shadow-lg">
                    <div className="border-b border-[var(--a-line)] px-3.5 py-2">
                      <p className="text-xs font-semibold text-[var(--a-ink)]">
                        {session?.displayName ?? effectiveMeta.label}
                      </p>
                      <p className="text-[11px] text-[var(--a-text-2)]">
                        Role: {effectiveRole}
                      </p>
                    </div>
                    <Link
                      href="/admin/settings"
                      className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--a-text)] hover:bg-[var(--a-tint-2)]"
                    >
                      <Settings className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
                      Account Settings
                    </Link>
                    <Link
                      href="/admin/privacy"
                      className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--a-text)] hover:bg-[var(--a-tint-2)]"
                    >
                      <Shield className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
                      Privacy & Sessions
                    </Link>
                    <Link
                      href="/admin/help"
                      className="flex items-center gap-2 px-3.5 py-2 text-xs text-[var(--a-text)] hover:bg-[var(--a-tint-2)]"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
                      Help & Support
                    </Link>
                    {isSuperOrigin ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setSwitchOpen(true);
                        }}
                        className="flex w-full items-center gap-2 border-t border-[var(--a-line)] px-3.5 py-2 text-left text-xs font-medium text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--a-pos)]" />
                        Switch Role (Super Admin)
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 border-t border-[var(--a-line)] px-3.5 py-2 text-left text-xs font-medium text-[var(--a-neg)] hover:bg-[var(--a-neg-bg)]"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          </header>

          {/* Governance / Read-Only Banner */}
          {(readOnly || session?.actingAs) && (
            <div className="border-b border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-2 sm:px-6">
              <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-[var(--a-ink)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--a-pos)]" />
                  {session?.actingAs ? (
                    <span>
                      <strong>Super Admin acting as {session.actingAs}</strong> —
                      every state change writes to the immutable audit log under{" "}
                      <code>{session.userId}</code>.
                    </span>
                  ) : (
                    <span>
                      <strong>Super Admin Read-Only Mode</strong> — write actions
                      are locked to enforce separation of duties. Switch roles
                      with password verification to execute operational changes.
                    </span>
                  )}
                </div>
                {isSuperOrigin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSwitchTarget(
                        effectiveRole === "SUPER_ADMIN"
                          ? "MODERATOR"
                          : "SUPER_ADMIN"
                      );
                      setSwitchOpen(true);
                    }}
                    className="rounded-[6px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
                  >
                    {session?.actingAs ? "Return to Super Admin" : "Switch Role"}
                  </button>
                ) : null}
              </div>
            </div>
          )}

          {/* Main Workspace Content */}
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
            {children}
          </main>
        </div>
      </div>

      {/* Command Palette (Ctrl/Cmd + K) */}
      {commandOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-50 flex items-start justify-center bg-[var(--a-scrim)] p-4 pt-16 sm:pt-24"
          onClick={() => setCommandOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-xl"
          >
            <div className="flex items-center gap-2 border-b border-[var(--a-line)] px-3.5 py-3">
              <Command className="h-4 w-4 text-[var(--a-text-2)]" />
              <input
                type="text"
                autoFocus
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Search allowed pages, TX IDs, KYC items, incidents, bookings..."
                className="w-full bg-transparent text-sm text-[var(--a-text)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                className="rounded border border-[var(--a-line)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--a-text-2)]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2">
              {filteredCommands.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[var(--a-text-2)]">
                  No matching pages or records for role {effectiveRole}.
                </p>
              ) : (
                filteredCommands.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      setCommandQuery("");
                      router.push(entry.href);
                    }}
                    className="flex w-full items-center justify-between rounded-[8px] px-3 py-2 text-left hover:bg-[var(--a-tint-2)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--a-ink)]">
                        {entry.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--a-text-2)]">
                        {entry.subtitle}
                      </p>
                    </div>
                    <span className="ml-2 shrink-0 rounded-full border border-[var(--a-line)] bg-[var(--a-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--a-ink)]">
                      {entry.group}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Super Admin Switch Role Modal */}
      {switchOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Switch Admin Role"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--a-scrim)] p-4"
        >
          <form
            onSubmit={handleSwitchRole}
            className="w-full max-w-md rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--a-ink)]">
                  Switch Operational Role
                </h2>
                <p className="mt-1 text-xs text-[var(--a-text-2)]">
                  Super Admin re-authentication issues an audited acting-as session
                  token for the target operations queue.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwitchOpen(false)}
                className="rounded-[6px] border border-[var(--a-line)] p-1 text-[var(--a-text-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--a-ink)]">
                  Target Role
                </label>
                <select
                  value={switchTarget}
                  onChange={(e) => setSwitchTarget(e.target.value as Role)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 py-2 text-xs text-[var(--a-text)]"
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label} ({r})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-[var(--a-ink)]">
                  Target Role Password (demo hint:{" "}
                  <code>{ROLE_META[switchTarget].demoPassword}</code>)
                </label>
                <input
                  type="password"
                  required
                  value={switchPassword}
                  onChange={(e) => setSwitchPassword(e.target.value)}
                  placeholder="Enter target role password"
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>

              {switchError ? (
                <p className="rounded-[8px] bg-[var(--a-neg-bg)] px-3 py-2 text-xs font-medium text-[var(--a-neg)]">
                  {switchError}
                </p>
              ) : null}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSwitchOpen(false)}
                className="rounded-[8px] border border-[var(--a-line)] px-3.5 py-2 text-xs font-medium text-[var(--a-text-2)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={switchBusy}
                className="rounded-[8px] bg-[var(--a-ink)] px-4 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:opacity-60"
              >
                {switchBusy ? "Verifying..." : "Verify & Switch"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <AdminShortcutsSheet
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
=======
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop / Tablet Persistent Sidebar */}
      <aside
        className={`hidden md:flex md:shrink-0 md:flex-col md:sticky md:top-0 md:h-dvh border-r border-slate-200/80 bg-white p-4 transition-all ${
          collapsed ? "md:w-[76px]" : "md:w-[240px]"
        }`}
      >
        {renderNav(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/35 flex">
          <div className="w-[268px] bg-white h-full p-4 shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav(false)}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="md:hidden w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search records, IDs, or hashes..."
                className="w-full min-h-[40px] pl-10 pr-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#165CE0]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canAccessAdminRoute(role, "/admin/sos") && (
              <Link
                href="/admin/sos"
                aria-label="Active safety notifications"
                className="relative w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-500" />
              </Link>
            )}

            {/* Read-Only Operator Pill */}
            <div className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
              <span className="w-7 h-7 rounded-full bg-[#165CE0] text-white text-xs font-medium flex items-center justify-center shrink-0">
                {ADMIN_ROLE_LABELS[role].slice(0, 2).toUpperCase()}
              </span>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-medium text-slate-900">
                  {ADMIN_ROLE_LABELS[role]}
                </p>
                <p className="text-[11px] text-slate-500 truncate max-w-[160px]">
                  {operatorEmail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
    </div>
  );
}
