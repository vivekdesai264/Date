"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Shield,
  MapPin,
  Scale,
  Tag,
  DollarSign,
  FileCheck,
  History,
  Settings,
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  AlertTriangle,
  User as UserIcon,
  X,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PERMISSIONS, hasPermission, type Permission } from "@/lib/permissions";
import { useRealtimeSos } from "@/lib/realtime";
import { useTheme } from "@/lib/theme";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import type { AdminRole, AdminUser } from "@/lib/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: Permission;
  badge?: React.ReactNode;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, permissions, logout, setSession } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { sosCount } = useRealtimeSos();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Global search shortcut (Cmd+K / Ctrl+K)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Navigation Items with RBAC permissions
  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/",
      icon: <Shield className="h-5 w-5 shrink-0" />,
    },
    {
      label: "Live SOS Map",
      href: "/sos",
      icon: <MapPin className="h-5 w-5 shrink-0 text-rose-500" />,
      permission: PERMISSIONS.SOS_VIEW,
      badge: sosCount > 0 ? (
        <span className="inline-flex h-2 w-2 rounded-full bg-rose-500 animate-ping" />
      ) : null,
    },
    {
      label: "KYC Review Queue",
      href: "/kyc",
      icon: <FileCheck className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.KYC_VIEW,
    },
    {
      label: "Moderation & Appeals",
      href: "/moderation",
      icon: <Scale className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.MODERATION_VIEW,
    },
    {
      label: "Taxonomy Manager",
      href: "/taxonomy",
      icon: <Tag className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.TAXONOMY_VIEW,
    },
    {
      label: "Finance & Ledger",
      href: "/finance",
      icon: <DollarSign className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.FINANCE_VIEW,
    },
    {
      label: "Audit Trail",
      href: "/audit",
      icon: <History className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.AUDIT_VIEW,
    },
    {
      label: "Operator Settings",
      href: "/settings",
      icon: <Settings className="h-5 w-5 shrink-0" />,
      permission: PERMISSIONS.SETTINGS_ADMIN,
    },
  ];

  // Filter nav items by active user role permissions
  const visibleNavItems = navItems.filter((item) => {
    if (!item.permission) return true;
    return hasPermission(permissions, item.permission);
  });

  const adminEmail = (user && "email" in user ? user.email : null) || "operator@safedate.internal";

  // Mock search results for quick navigation
  const searchResults = [
    { type: "BOOKING", id: "BK-2026-9041", title: "Active Companion Date • Indiranagar", href: "/sos" },
    { type: "USER", id: "USR-CMP-819", title: "Aarav Patel (Companion KYC Pending)", href: "/kyc" },
    { type: "INCIDENT", id: "INC-NLP-4402", title: "Conversational NLP Flag • Confidence 0.89", href: "/moderation" },
    { type: "TRANSACTION", id: "TXN-RZP-1084", title: "₹100 UPI AutoPay Mandate", href: "/finance" },
  ].filter(
    (item) =>
      searchQuery === "" ||
      item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const notifications = [
    { id: "n1", title: "SOS Alert Dispatched", time: "2m ago", unread: true, href: "/sos" },
    { id: "n2", title: "New Companion KYC Submitted", time: "14m ago", unread: true, href: "/kyc" },
    { id: "n3", title: "Mandate Grace Period Ending (3)", time: "1h ago", unread: false, href: "/finance" },
  ];

  const handleRoleSwitch = (newRole: AdminRole) => {
    if (!user) return;
    const permissionsMap: Record<string, string[]> = {
      SUPER_ADMIN: ["*"],
      TRUST_SAFETY_OPERATOR: ["kyc:view", "moderation:view", "sos:view", "sos:ack", "audit:view"],
      SENIOR_MODERATOR: ["kyc:view", "moderation:view", "moderation:appeal:decide", "sos:view", "sos:ack", "audit:view"],
      PRODUCT_MANAGER: ["taxonomy:view", "taxonomy:edit", "taxonomy:publish", "audit:view"],
      COMMUNITY_MANAGER: ["taxonomy:view", "taxonomy:edit", "audit:view"],
      FINANCE_OPS: ["finance:view", "finance:refund", "audit:view"],
    };
    const updatedUser: AdminUser = {
      ...(user as AdminUser),
      role: newRole,
      permissions: permissionsMap[newRole] || [],
    };
    setSession(updatedUser, new Date(Date.now() + 15 * 60 * 1000).toISOString(), false);
    setUserMenuOpen(false);
  };

  const roleColors: Record<string, "brand" | "danger" | "warning" | "purple" | "default"> = {
    SUPER_ADMIN: "brand",
    TRUST_SAFETY_OPERATOR: "danger",
    SENIOR_MODERATOR: "purple",
    PRODUCT_MANAGER: "default",
    COMMUNITY_MANAGER: "default",
    FINANCE_OPS: "warning",
  };

  const isAuthRoute =
    pathname === "/login" ||
    pathname?.startsWith("/login/") ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950 font-sans transition-colors duration-200">
      {/* ── Desktop Collapsible Sidebar ────────────────────────────── */}
      <aside
        className={`hidden md:flex flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-all duration-300 z-30 ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Logo & Toggle Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <Link href="/" className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Shield className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                  Trust &amp; Safety
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400 mt-1">
                  Ops Console
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus:outline-none"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? "bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 shadow-sm font-semibold"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
                }`}
              >
                {item.icon}
                {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
                {!isCollapsed && item.badge}
              </Link>
            );
          })}
        </nav>

        {/* Privacy Boundary Badge & Quick Switch */}
        <div className="border-t border-slate-200 p-3 dark:border-slate-800">
          {!isCollapsed ? (
            <div className="rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600 dark:bg-slate-950 dark:text-slate-400">
              <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                <span>🛡️</span> Strict Privacy Active
              </p>
              <p className="mt-0.5 text-[10px] leading-tight">
                Raw selfies purged. ID numbers masked per Indian regulations.
              </p>
            </div>
          ) : (
            <div className="flex justify-center" title="Strict Privacy Active: No raw selfies stored">
              <span className="text-sm">🛡️</span>
            </div>
          )}

          {!isCollapsed && (
            <div className="mt-3 flex items-center justify-between text-xs font-semibold">
              <Link href="/dev/ui" className="text-brand-600 hover:underline dark:text-brand-400">
                UI Kit →
              </Link>
              <Link href="/partner" className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">
                Partner Portal →
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* ── Main Content Container ─────────────────────────────────── */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Search Bar (Trigger) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:border-slate-600 sm:w-64"
              >
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <span className="flex-1 text-left">Search Booking, User, ID…</span>
                <kbd className="hidden rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:bg-slate-700 dark:text-slate-300 sm:inline-block">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Realtime SOS Pill */}
            <Link
              href="/sos"
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-all ${
                sosCount > 0
                  ? "bg-rose-500 text-white shadow-sos animate-pulse"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
              }`}
              title="Real-time unacknowledged SOS count"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>SOS: {sosCount}</span>
            </Link>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus:outline-none"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Bell with Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen(!notifOpen)}
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 focus:outline-none"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.some((n) => n.unread) && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Notifications
                    </span>
                    <span className="text-[10px] text-brand-600 cursor-pointer hover:underline">
                      Mark all read
                    </span>
                  </div>
                  <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setNotifOpen(false)}
                        className="block py-2.5 px-1 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded"
                      >
                        <div className="flex items-start justify-between">
                          <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {n.title}
                          </p>
                          {n.unread && <span className="h-1.5 w-1.5 rounded-full bg-rose-500 mt-1" />}
                        </div>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Menu Dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 font-bold text-xs text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  {user?.name
                    ? user.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                    : "OP"}
                </div>
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                    {user?.name || "Priya Sharma"}
                  </p>
                  <div className="mt-0.5">
                    <Badge variant={roleColors[role || "SUPER_ADMIN"] || "brand"} size="sm">
                      {role || "SUPER_ADMIN"}
                    </Badge>
                  </div>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
                  <div className="border-b border-slate-100 p-2 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {user?.name || "Priya Sharma"}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{adminEmail}</p>
                    <div className="mt-1">
                      <Badge variant={roleColors[role || "SUPER_ADMIN"] || "brand"} size="sm">
                        {role || "SUPER_ADMIN"}
                      </Badge>
                    </div>
                  </div>

                  <div className="py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <UserIcon className="h-4 w-4" />
                      <span>Profile &amp; Session Info</span>
                    </button>
                    <Link
                      href="/settings"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Security &amp; RBAC</span>
                    </Link>
                  </div>

                  {/* Dev Role Switcher */}
                  <div className="border-t border-slate-100 pt-2 pb-1 px-2 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Switch Role (Demo Mode)
                    </span>
                    <div className="mt-1 grid grid-cols-2 gap-1 text-[10px]">
                      {(
                        [
                          "SUPER_ADMIN",
                          "TRUST_SAFETY_OPERATOR",
                          "SENIOR_MODERATOR",
                          "PRODUCT_MANAGER",
                          "COMMUNITY_MANAGER",
                          "FINANCE_OPS",
                        ] as const
                      ).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => handleRoleSwitch(r)}
                          className={`rounded px-1.5 py-1 text-left truncate transition-colors ${
                            role === r
                              ? "bg-brand-600 text-white font-bold"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {r.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-1 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout().then(() => router.push("/login"));
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Page Content ─────────────────────────────────────────── */}
        <main className="flex-1 p-4 sm:p-6 md:p-8">{children}</main>
      </div>

      {/* ── Mobile Sidebar Drawer ───────────────────────────────────── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative flex w-72 flex-col bg-white p-4 shadow-2xl dark:bg-slate-900 z-10">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-brand-600" />
                <span className="font-bold text-slate-900 dark:text-white">Ops Console</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5 py-4 overflow-y-auto">
              {visibleNavItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                    pathname === item.href
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </div>
                  {item.badge}
                </Link>
              ))}
            </nav>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800 text-xs">
              <Link
                href="/partner"
                className="flex items-center justify-between font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400"
              >
                <span>Switch to Partner Portal</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ── Global Search Modal (Ctrl+K) ────────────────────────────── */}
      <Modal
        isOpen={searchOpen}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery("");
        }}
        title="Quick Navigation & Global Search"
        size="md"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 h-4 w-4 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search by Booking ID, User ID, or Incident ID…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
            {searchResults.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No matching records found.</p>
            ) : (
              searchResults.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                    router.push(item.href);
                  }}
                  className="flex w-full items-center justify-between py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-left rounded"
                >
                  <div>
                    <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">
                      {item.id}
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{item.title}</p>
                  </div>
                  <Badge variant="default" size="sm">
                    {item.type}
                  </Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* ── Profile & Active Session Modal ──────────────────────────── */}
      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Operator Profile & Security Sessions"
        size="sm"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Operator:</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">{user?.name}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Email:</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">{adminEmail}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Assigned Role:</span>
              <Badge variant="brand" size="sm">
                {role}
              </Badge>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Current Active Session
            </h3>
            <div className="rounded-lg border border-slate-200 p-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400 space-y-1">
              <div className="flex justify-between">
                <span>Idle Timeout:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">15 minutes</span>
              </div>
              <div className="flex justify-between">
                <span>Security Token:</span>
                <span className="font-semibold text-emerald-600">httpOnly Cookie (Strict)</span>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
