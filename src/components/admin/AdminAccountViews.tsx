"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Bell,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  LogOut,
  Search,
  Send,
  Shield,
} from "lucide-react";
import { ADMIN_ROLES, ROLE_META, type Role } from "@/portals/auth/roles";
import { getEffectiveRole, hasPermission } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import {
  listAuditEntries,
  readAuditEntriesForRoleModule,
  recordRoleSwitchAudit,
} from "@/portals/services/auditService";
import type { AuditLogEntry } from "@/portals/mock/portalData";
import {
  AdminEmptyState,
  AdminPageHeader,
  AdminTable,
  AdminToastStack,
  formatIstTimestamp,
  type AdminToast,
} from "./AdminPrimitives";
import {
  readAdminAccountProfile,
  readAdminNotificationPrefs,
  readAdminSessions,
  writeAdminAccountProfile,
  writeAdminNotificationPrefs,
  writeAdminSessions,
  type AdminNotificationPrefs,
  type AdminSessionDevice,
} from "./adminStorage";

export function AdminSettingsView() {
  const router = useRouter();
  const { session, setSession } = usePortalSession();
  const effectiveRole = session ? getEffectiveRole(session) : "SUPER_ADMIN";
  const isSuperOrigin =
    session?.role === "SUPER_ADMIN" || session?.originRole === "SUPER_ADMIN";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [prefs, setPrefs] = useState<AdminNotificationPrefs>({
    sosEscalations: true,
    appealsQueue: true,
    kycFlags: true,
    failedMandates: true,
    taxonomyPublishes: false,
  });

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);

  const [switchTarget, setSwitchTarget] = useState<Role>("MODERATOR");
  const [switchPassword, setSwitchPassword] = useState("");
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [switchBusy, setSwitchBusy] = useState(false);

  const [toasts, setToasts] = useState<AdminToast[]>([]);

  function pushToast(message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    if (!session) return;
    const p = readAdminAccountProfile(session);
    setName(p.displayName);
    setEmail(p.email);
    setPhone(p.phone);
    setPrefs(readAdminNotificationPrefs());
  }, [session]);

  if (!session) return null;

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    if (!name.trim() || !email.includes("@")) {
      pushToast("Enter a valid operator name and email.");
      return;
    }
    writeAdminAccountProfile(session, {
      displayName: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
    });
    pushToast(`Saved operator details for ${name.trim()}.`);
  }

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdError(null);
    if (!currentPwd.trim()) {
      setPwdError("Current password is required.");
      return;
    }
    if (newPwd.length < 8) {
      setPwdError("New password must be at least 8 characters.");
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("New password and confirmation do not match.");
      return;
    }
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
    pushToast("Password updated in session policy.");
  }

  function togglePref(key: keyof AdminNotificationPrefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    writeAdminNotificationPrefs(next);
    pushToast(`Alert preference "${key}" ${next[key] ? "enabled" : "muted"}.`);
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
        body: JSON.stringify({ targetRole: switchTarget, password: switchPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSwitchError(data.error ?? "Role password verification failed.");
        setSwitchBusy(false);
        return;
      }
      recordRoleSwitchAudit(session, switchTarget);
      setSession(data.session);
      setSwitchPassword("");
      setSwitchBusy(false);
      router.push(data.redirectTo ?? ROLE_META[switchTarget].homePath);
      router.refresh();
    } catch {
      setSwitchError("Unable to reach role switch verifier.");
      setSwitchBusy(false);
    }
  }

  async function handleSignOut() {
    await fetch("/api/portal/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ portal: "admin" }),
    });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Admin Account"
        title="Account & Notification Settings"
        purpose="Manage operator profile details, alert routing preferences, password policy, and role session controls."
        actions={
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--a-neg)] hover:bg-[var(--a-neg-bg)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Operator Profile & Password */}
        <div className="space-y-6 lg:col-span-7">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]"
          >
            <h2 className="text-sm font-semibold text-[var(--a-ink)]">
              Operator Identity
            </h2>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Displayed in internal incident annotations and escalation logs.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Internal Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  On-Call Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Assigned Session Role
                </label>
                <div className="mt-1 flex h-[34px] items-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 text-xs font-semibold text-[var(--a-ink)]">
                  {effectiveRole} · {session.userId}
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-[8px] bg-[var(--a-ink)] px-4 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
              >
                Save Operator Details
              </button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[var(--a-pos)]" />
              <h2 className="text-sm font-semibold text-[var(--a-ink)]">
                Password Policy Verification
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Demo policy enforcement requires minimum 8 characters and matching
              confirmation.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Confirm New
                </label>
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
                />
              </div>
            </div>
            {pwdError ? (
              <p className="mt-3 rounded-[8px] bg-[var(--a-neg-bg)] px-3 py-2 text-xs font-medium text-[var(--a-neg)]">
                {pwdError}
              </p>
            ) : null}
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>

        {/* Right 5 cols: Notification Preferences + Super Admin Switch */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--a-pos)]" />
              <h2 className="text-sm font-semibold text-[var(--a-ink)]">
                Notification Preferences
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Control which queue alerts appear in your top-bar inbox.
            </p>
            <div className="mt-4 divide-y divide-[var(--a-line)]">
              {(
                [
                  {
                    key: "sosEscalations",
                    label: "SOS Critical Escalations",
                    desc: "Immediate banner when venue geofence triggers.",
                  },
                  {
                    key: "kycFlags",
                    label: "KYC High-Risk Alerts",
                    desc: "OCR or liveness match below 0.72 threshold.",
                  },
                  {
                    key: "failedMandates",
                    label: "UPI AutoPay Mandate Failures",
                    desc: "Grace-period expiry & double-entry hold warnings.",
                  },
                  {
                    key: "taxonomyPublishes",
                    label: "Taxonomy Snapshot Publishes",
                    desc: "EN + HI dictionary releases and version diffs.",
                  },
                  {
                    key: "appealsQueue",
                    label: "Moderation Queue Thresholds",
                    desc: "Hourly NLP/NSFW appeal backlog > 25 items.",
                  },
                ] as const
              ).map((item) => {
                const enabled = prefs[item.key];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[var(--a-ink)]">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[var(--a-text-2)]">
                        {item.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => togglePref(item.key)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                        enabled
                          ? "border-[var(--a-pos)] bg-[var(--a-pos)]"
                          : "border-[var(--a-line)] bg-[var(--a-canvas)]"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-[var(--a-surface)] transition-transform ${
                          enabled ? "translate-x-5" : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {isSuperOrigin ? (
            <form
              onSubmit={handleSwitchRole}
              className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]"
            >
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 text-[var(--a-pos)]" />
                <h2 className="text-sm font-semibold text-[var(--a-ink)]">
                  Super Admin Role Switcher
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
                Re-authenticate with the target role password to step into an
                operational queue with full audit attribution.
              </p>
              <div className="mt-3 space-y-3">
                <select
                  value={switchTarget}
                  onChange={(e) => setSwitchTarget(e.target.value as Role)}
                  className="w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label} ({r})
                    </option>
                  ))}
                </select>
                <input
                  type="password"
                  value={switchPassword}
                  onChange={(e) => setSwitchPassword(e.target.value)}
                  placeholder={`Password (${ROLE_META[switchTarget].demoPassword})`}
                  className="w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
                {switchError ? (
                  <p className="rounded-[8px] bg-[var(--a-neg-bg)] px-3 py-2 text-xs text-[var(--a-neg)]">
                    {switchError}
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={switchBusy}
                  className="w-full rounded-[8px] bg-[var(--a-ink)] px-4 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:opacity-60"
                >
                  {switchBusy ? "Verifying..." : "Verify & Switch Role"}
                </button>
              </div>
            </form>
          ) : null}
        </div>
      </div>

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export function AdminPrivacyView() {
  const { session } = usePortalSession();
  const [sessions, setSessions] = useState<AdminSessionDevice[]>([]);
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  function pushToast(message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    if (!session) return;
    setSessions(readAdminSessions(session.userId));
  }, [session]);

  const recentAuditEntries = useMemo<AuditLogEntry[]>(() => {
    if (!session) return [];
    const role = getEffectiveRole(session);
    try {
      if (hasPermission(role, "audit:read")) {
        return listAuditEntries(session).slice(0, 12);
      }
      const modules: AuditLogEntry["module"][] = [
        "kyc",
        "moderation",
        "sos",
        "taxonomy",
        "finance",
      ];
      return modules
        .flatMap((mod) => readAuditEntriesForRoleModule(session, mod))
        .filter((e) => e.actorRole === role || e.actorId === session.userId)
        .slice(0, 12);
    } catch {
      return [];
    }
  }, [session]);

  if (!session) return null;

  function handleSignOutOtherSessions() {
    if (!session) return;
    const onlyCurrent = sessions.filter((s) => s.current);
    setSessions(onlyCurrent);
    writeAdminSessions(session.userId, onlyCurrent);
    pushToast("Other console sessions revoked. Current workstation remains active.");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Security & Governance"
        title="Privacy, Sessions & Actor Trail"
        purpose="Inspect active browser workstations and review immutable audit events recorded under your operator role."
        actions={
          <button
            type="button"
            disabled={sessions.length <= 1}
            onClick={handleSignOutOtherSessions}
            className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--a-neg)] hover:bg-[var(--a-neg-bg)] disabled:opacity-50"
          >
            Sign Out Other Sessions
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[var(--a-pos)]" />
              <h2 className="text-sm font-semibold text-[var(--a-ink)]">
                Active Operator Sessions
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Cookies use HTTP-only HMAC signing scoped strictly to{" "}
              <code>/admin/*</code> routes.
            </p>
            <div className="mt-4 space-y-3">
              {sessions.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--a-ink)]">
                      {item.device}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.current
                          ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                          : "bg-[var(--a-tint)] text-[var(--a-text-2)]"
                      }`}
                    >
                      {item.current ? "Current Session" : "Secondary"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--a-text-2)]">
                    {item.location}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--a-text-2)]">
                    Last seen: {item.lastActive}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {recentAuditEntries.length === 0 ? (
            <AdminEmptyState
              title="No module audit entries recorded yet"
              description="Audit entries appear here as actions execute inside your role-scoped queues."
            />
          ) : (
            <AdminTable
              rows={recentAuditEntries}
              rowKey={(r) => r.id}
              columns={[
                {
                  key: "ts",
                  header: "Timestamp (IST)",
                  sortValue: (r) => r.createdAt,
                  render: (r) => (
                    <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                      {formatIstTimestamp(r.createdAt)}
                    </span>
                  ),
                },
                {
                  key: "module",
                  header: "Module",
                  sortValue: (r) => r.module,
                  render: (r) => (
                    <span className="rounded bg-[var(--a-tint)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--a-ink)]">
                      {r.module}
                    </span>
                  ),
                },
                {
                  key: "action",
                  header: "Action",
                  sortValue: (r) => r.action,
                  render: (r) => (
                    <div>
                      <p className="text-xs font-semibold text-[var(--a-ink)]">
                        {r.action} · {r.targetRef}
                      </p>
                      <p className="text-[11px] text-[var(--a-text-2)]">
                        {r.reasonCode}
                        {r.note ? ` — ${r.note}` : ""}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "actor",
                  header: "Actor",
                  render: (r) => (
                    <span className="text-xs text-[var(--a-text-2)]">
                      {r.actorRole}
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}

const ADMIN_FAQS = [
  {
    id: "faq-super-ro",
    tag: "Governance",
    q: "Why are write buttons disabled for Super Admin?",
    a: "Separation of duties enforces read-only posture on SUPER_ADMIN oversight views. Use Switch Role with password re-authentication to act inside a specific operational queue.",
  },
  {
    id: "faq-kyc-ocr",
    tag: "KYC",
    q: "How are Digilocker OCR scores inspected without camera photos?",
    a: "Admin KYC strictly omits consumer camera media. Reviewers inspect structured Digilocker document hashes, OCR field confidence, age flags, and match scores.",
  },
  {
    id: "faq-finance-split",
    tag: "Finance",
    q: "How does the 80/20 escrow split work across Passes & AutoPay?",
    a: "Booked date venue passes route 80% into partner payable escrow and 20% to Date² platform revenue. ₹50 and ₹100 UPI AutoPay mandates track grace windows before soft-lock.",
  },
  {
    id: "faq-taxonomy-hi",
    tag: "Taxonomy",
    q: "What blocks a Taxonomy draft from publishing live?",
    a: "Every active interest chip requires both non-empty English and Devanagari (Hindi) labels plus unique lowercase slug identifiers.",
  },
  {
    id: "faq-sos-geofence",
    tag: "SOS",
    q: "What triggers an active SOS escalation pin?",
    a: "Venue check-in expirations, geofence boundary drift, or direct panic alerts promote a booking to the live dispatch queue with emergency contact telemetry.",
  },
];

export function AdminHelpView() {
  const { session } = usePortalSession();
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("KYC & Safety");
  const [details, setDetails] = useState("");
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ADMIN_FAQS;
    return ADMIN_FAQS.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.tag.toLowerCase().includes(q)
    );
  }, [query]);

  function handleSubmitTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) return;
    const id = `D2OPS-${Math.floor(10000 + Math.random() * 89999)}`;
    setSubmittedTicket(id);
    setSubject("");
    setDetails("");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Runbooks & Escalation"
        title="Operations Help & Support"
        purpose="Search internal runbook answers, jump to session security controls, or file a tracked engineering ticket."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--a-pos)]" />
                <h2 className="text-sm font-semibold text-[var(--a-ink)]">
                  Searchable Operations Runbook
                </h2>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--a-text-2)]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter FAQs by keyword..."
                  className="w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--a-text)]"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {filteredFaqs.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--a-text-2)]">
                  No runbook entries match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                filteredFaqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--a-ink)]">
                        {faq.q}
                      </p>
                      <span className="shrink-0 rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--a-pos)]">
                        {faq.tag}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--a-text-2)]">
                      {faq.a}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-3 text-xs">
            <span className="font-semibold text-[var(--a-ink)]">
              Internal Policies:
            </span>
            <Link
              href="/admin/privacy"
              className="font-medium text-[var(--a-pos)] hover:underline"
            >
              Session & Audit Trail Policy
            </Link>
            <span className="text-[var(--a-text-2)]">·</span>
            <Link
              href="/admin/settings"
              className="font-medium text-[var(--a-pos)] hover:underline"
            >
              Alert Routing Configuration
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitTicket}
            className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]"
          >
            <h2 className="text-sm font-semibold text-[var(--a-ink)]">
              Contact Ops Engineering
            </h2>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Escalate gateway webhook stalls, map provider outages, or RBAC
              anomalies for role{" "}
              <span className="font-semibold text-[var(--a-ink)]">
                {session ? getEffectiveRole(session) : "ADMIN"}
              </span>
              .
            </p>

            {submittedTicket ? (
              <div className="mt-4 rounded-[10px] border border-[var(--a-pos)] bg-[var(--a-pos-bg)] p-4 text-xs text-[var(--a-pos)]">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  Ticket {submittedTicket} logged
                </div>
                <p className="mt-1 text-[11px]">
                  On-call platform reliability engineer notified. Response SLA:
                  15 minutes for critical incidents.
                </p>
              </div>
            ) : null}

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Queue Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                >
                  <option>KYC & Safety</option>
                  <option>Razorpay & AutoPay Mandates</option>
                  <option>SOS Live Dispatch</option>
                  <option>Taxonomy Dictionary</option>
                  <option>RBAC & Session Access</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief incident summary..."
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--a-ink)]">
                  Telemetry / Steps to Reproduce
                </label>
                <textarea
                  rows={4}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Include TX ID, Booking ID, city filter, or browser console trace..."
                  className="mt-1 w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs text-[var(--a-text)]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--a-ink)] px-4 py-2.5 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
              >
                <Send className="h-3.5 w-3.5" />
                Submit Support Ticket
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
