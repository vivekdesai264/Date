"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Crown,
  Database,
  KeyRound,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  ScrollText,
  Search,
  ShieldAlert,
  Siren,
  Store,
  Tags,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  getNavItemsForRole,
  type RoutePolicy,
} from "@/portals/auth/permissions";
import { ADMIN_ROLES, ROLE_META, type Role } from "@/portals/auth/roles";
import {
  PORTAL_CITIES,
  usePortalSession,
  type PortalCity,
} from "@/portals/guards/PortalSessionContext";
import { recordRoleSwitchAudit } from "@/portals/services/auditService";
import { readPortalStorage, writePortalStorage } from "@/portals/services/portalStorage";

const RAIL_STORAGE_SUFFIX = "rail:v1";

function NavIcon({ iconKey }: { iconKey: RoutePolicy["iconKey"] }) {
  const cls = "h-4 w-4 shrink-0";
  switch (iconKey) {
    case "crown":
      return <Crown className={cls} />;
    case "shield":
      return <ShieldAlert className={cls} />;
    case "userCheck":
      return <UserCheck className={cls} />;
    case "siren":
      return <Siren className={cls} />;
    case "tags":
      return <Tags className={cls} />;
    case "wallet":
      return <Wallet className={cls} />;
    case "keyRound":
      return <KeyRound className={cls} />;
    case "scrollText":
      return <ScrollText className={cls} />;
    case "store":
      return <Store className={cls} />;
    case "database":
      return <Database className={cls} />;
    case "qr":
      return <QrCode className={cls} />;
    case "receipt":
      return <Receipt className={cls} />;
    case "barChart":
      return <BarChart3 className={cls} />;
  }
}

export function PortalShell({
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
  const { session, effectiveRole, cityFilter, setCityFilter, setSession } =
    usePortalSession();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Super Admin password-verified switch modal
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchTarget, setSwitchTarget] = useState<Role>("MODERATOR");
  const [switchPassword, setSwitchPassword] = useState("");
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCollapsed(readPortalStorage<boolean>(RAIL_STORAGE_SUFFIX, false));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleRail = () => {
    const next = !collapsed;
    setCollapsed(next);
    writePortalStorage(RAIL_STORAGE_SUFFIX, next);
  };

  const navItems = getNavItemsForRole(effectiveRole);
  const searchResults = searchQuery.trim()
    ? navItems.filter(
        (item) =>
          item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.module.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const isSuperOrigin =
    session.role === "SUPER_ADMIN" || session.originRole === "SUPER_ADMIN";
  const roleMeta = ROLE_META[effectiveRole];

  const handleLogout = async () => {
    await fetch("/api/portal/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: session.portal }),
    });
    router.replace(
      session.portal === "admin" ? "/admin/login" : "/partner/login"
    );
    router.refresh();
  };

  const handleSubmitSwitch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSwitchError(null);
    setSwitching(true);
    try {
      const res = await fetch("/api/portal/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetRole: switchTarget,
          password: switchPassword,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        session?: typeof session;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok || !data.session) {
        setSwitchError(data.error ?? "Role switch rejected.");
        return;
      }
      recordRoleSwitchAudit(session, switchTarget);
      setSession(data.session);
      setSwitchOpen(false);
      setSwitchPassword("");
      router.push(data.redirectTo ?? ROLE_META[switchTarget].homePath);
      router.refresh();
    } catch {
      setSwitchError("Unable to complete role switch.");
    } finally {
      setSwitching(false);
    }
  };

  const railWidthClass = collapsed ? "lg:w-[72px]" : "lg:w-[240px]";
  const mainPadClass = collapsed ? "lg:pl-[72px]" : "lg:pl-[240px]";

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--p-warm-paper)] text-[var(--p-ink)]">
      {/* Desktop Left Rail & Mobile Off-Canvas Drawer */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-[#1C2134]/50 lg:hidden"
        />
      )}

      <aside
        aria-label="Portal navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between border-r border-[var(--p-sky-border)] bg-[var(--p-white)] transition-all duration-200 ${
          mobileNavOpen ? "translate-x-0 w-[240px]" : "-translate-x-full lg:translate-x-0"
        } ${railWidthClass}`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex h-16 items-center justify-between border-b border-[var(--p-sky-border)] px-3">
            <Link
              href={roleMeta.homePath}
              className="flex min-h-[48px] items-center gap-2 rounded-[8px] px-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-lilac)]"
            >
              <span className="text-lg font-extrabold tracking-tight text-[var(--p-ink)]">
                date<sup className="text-xs font-bold">2</sup>
              </span>
              {!collapsed && (
                <span className="rounded-[8px] bg-[var(--p-sky)] px-2 py-0.5 text-xs font-bold text-[var(--p-ink)]">
                  {roleMeta.shortLabel}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleRail}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] text-[var(--p-ink)] hover:bg-[var(--p-mist)]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close menu"
              className="inline-flex h-12 w-12 items-center justify-center rounded-[8px] text-[var(--p-ink)] lg:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
            {navItems.map((item) => {
              const active =
                pathname === item.path || pathname.startsWith(`${item.path}/`);
              return (
                <Link
                  key={item.path}
                  href={item.path}
                  onClick={() => setMobileNavOpen(false)}
                  title={item.label}
                  className={`flex min-h-[48px] items-center gap-3 rounded-[8px] px-3 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-lilac)] ${
                    active
                      ? "bg-[var(--p-ink)] text-[var(--p-white)]"
                      : "text-[var(--p-slate)] hover:bg-[var(--p-mist)] hover:text-[var(--p-ink)]"
                  }`}
                >
                  <NavIcon iconKey={item.iconKey} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[var(--p-sky-border)] p-2.5">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex min-h-[48px] w-full items-center gap-3 rounded-[8px] px-3 text-sm font-semibold text-[var(--p-slate)] hover:bg-[var(--p-mist)] hover:text-[var(--p-ink)]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex min-h-[100dvh] flex-col transition-all duration-200 ${mainPadClass}`}>
        {/* Acting-as Persistent Super Admin Banner */}
        {session.actingAs && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--p-ink-border)] bg-[var(--p-lilac)] px-4 py-2 text-sm font-bold text-[var(--p-ink)]"
          >
            <span>
              Acting as {ROLE_META[session.actingAs].label} · Actions logged
              under Super Admin oversight
            </span>
            <button
              type="button"
              onClick={() => {
                setSwitchTarget("SUPER_ADMIN");
                setSwitchOpen(true);
              }}
              className="min-h-[36px] rounded-[8px] bg-[var(--p-ink)] px-3 text-xs font-bold text-[var(--p-white)]"
            >
              Return to Super Admin
            </button>
          </div>
        )}

        {/* Top Utility Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--p-sky-border)] bg-[var(--p-white)]/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-12 w-12 items-center justify-center rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] text-[var(--p-ink)] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>

              {/* Global Role-Scoped Search */}
              <div className="relative">
                <div className="flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3">
                  <Search className="h-4 w-4 text-[var(--p-muted)]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search modules (Ctrl+K)..."
                    aria-label="Search allowed modules"
                    className="w-36 bg-transparent text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus:outline-none sm:w-56"
                  />
                </div>
                {searchResults.length > 0 && (
                  <div className="absolute left-0 top-14 z-40 w-72 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-2 shadow-sm">
                    {searchResults.map((res) => (
                      <Link
                        key={res.path}
                        href={res.path}
                        onClick={() => setSearchQuery("")}
                        className="flex min-h-[48px] items-center justify-between rounded-[8px] px-3 py-2 text-sm hover:bg-[var(--p-mist)]"
                      >
                        <span className="font-semibold text-[var(--p-ink)]">
                          {res.label}
                        </span>
                        <span className="text-xs text-[var(--p-slate)]">
                          {res.module}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* City Filter */}
              <select
                aria-label="Filter datasets by city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value as PortalCity)}
                className="min-h-[48px] rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm font-semibold text-[var(--p-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-lilac)]"
              >
                {PORTAL_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city === "ALL" ? "All Cities" : city}
                  </option>
                ))}
              </select>

              {/* Notifications Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Portal notifications"
                  className="relative inline-flex h-12 w-12 items-center justify-center rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] text-[var(--p-ink)] hover:bg-[var(--p-mist)]"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[var(--p-pink)]" />
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-14 z-40 w-72 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-4 text-sm shadow-sm">
                    <p className="font-bold text-[var(--p-ink)]">
                      Operational Alerts
                    </p>
                    <ul className="mt-2 space-y-2 text-[var(--p-slate)]">
                      <li>• BK-9088 SOS priority active in Bandra West</li>
                      <li>• 2 KYC records flagged for manual OCR verification</li>
                      <li>• Razorpay failed-mandate grace period tracking active</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* Session Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[var(--p-ink-border)] bg-[var(--p-ink)] px-3.5 text-sm font-semibold text-[var(--p-white)]"
                >
                  <span>{roleMeta.shortLabel}</span>
                </button>
                {menuOpen && (
                  <div className="absolute right-0 top-14 z-40 w-64 space-y-1 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-3 shadow-sm">
                    <div className="border-b border-[var(--p-mist)] pb-2">
                      <p className="text-sm font-bold text-[var(--p-ink)]">
                        {roleMeta.label}
                      </p>
                      <p className="text-xs text-[var(--p-slate)]">
                        ID: {session.userId} · {session.portal.toUpperCase()}
                      </p>
                    </div>
                    {isSuperOrigin && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          setSwitchTarget(
                            session.actingAs ? "SUPER_ADMIN" : "MODERATOR"
                          );
                          setSwitchOpen(true);
                        }}
                        className="flex min-h-[48px] w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm font-semibold text-[var(--p-ink)] hover:bg-[var(--p-mist)]"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                        <span>Switch role (password check)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLogout()}
                      className="flex min-h-[48px] w-full items-center gap-2 rounded-[8px] px-3 text-left text-sm font-semibold text-[var(--p-ink)] hover:bg-[var(--p-mist)]"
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

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--p-ink)]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[var(--p-slate)]">{subtitle}</p>
              )}
            </div>
            {effectiveRole === "SUPER_ADMIN" && (
              <span className="rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-lilac)] px-3 py-1.5 text-xs font-bold text-[var(--p-ink)]">
                READ-ONLY GOVERNANCE MODE
              </span>
            )}
          </div>

          {children}
        </main>
      </div>

      {/* Super Admin Password-Verified Switch Role Dialog */}
      {switchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Switch role"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2134]/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={(e) => void handleSubmitSwitch(e)}
            className="w-full max-w-md space-y-4 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-6"
          >
            <div>
              <h2 className="text-lg font-bold text-[var(--p-ink)]">
                Switch Effective Role
              </h2>
              <p className="mt-1 text-sm text-[var(--p-slate)]">
                Re-enter your Super Admin password to issue an acting-as session
                cookie and record an audit entry.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="switch-role-target"
                className="block text-sm font-semibold text-[var(--p-ink)]"
              >
                Target Admin Role
              </label>
              <select
                id="switch-role-target"
                value={switchTarget}
                onChange={(e) => setSwitchTarget(e.target.value as Role)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm text-[var(--p-ink)]"
              >
                {ADMIN_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_META[r].label} ({r})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="switch-role-password"
                className="block text-sm font-semibold text-[var(--p-ink)]"
              >
                Super Admin Password
              </label>
              <input
                id="switch-role-password"
                type="password"
                required
                value={switchPassword}
                onChange={(e) => setSwitchPassword(e.target.value)}
                placeholder="Enter Super Admin password"
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm text-[var(--p-ink)]"
              />
            </div>

            {switchError && (
              <p className="rounded-[8px] bg-[var(--p-pink)] px-3 py-2 text-sm font-semibold text-[var(--p-ink)]">
                {switchError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setSwitchOpen(false);
                  setSwitchPassword("");
                  setSwitchError(null);
                }}
                className="min-h-[48px] rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-4 text-sm font-semibold text-[var(--p-ink)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={switching}
                className="min-h-[48px] rounded-[8px] bg-[var(--p-ink)] px-4 text-sm font-semibold text-[var(--p-white)] disabled:opacity-50"
              >
                {switching ? "Verifying..." : "Verify & Switch"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
