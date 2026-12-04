"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  Download,
  HelpCircle,
  Lock,
  LogOut,
  Monitor,
  Settings,
  ShieldCheck,
  Store,
} from "lucide-react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import { ROLE_META } from "@/portals/auth/roles";
import {
  getPartnerMonthlyStatements,
  getPartnerVenues,
} from "@/portals/services/partnerService";
import {
  PartnerEmptyState,
  PartnerToastStack,
  type PartnerToast,
} from "./PartnerPrimitives";
import {
  readPartnerAccountProfile,
  readPartnerNotificationPrefs,
  readPartnerNotifications,
  readPartnerSessions,
  writePartnerAccountProfile,
  writePartnerNotificationPrefs,
  writePartnerSessions,
  type PartnerAccountProfile,
  type PartnerNotificationPrefs,
  type PartnerSessionDevice,
} from "./partnerStorage";

export function PartnerMoreHubView() {
  const { session } = usePortalSession();
  const roleMeta = ROLE_META[session.role];

  const items = [
    {
      label: "Venue Onboarding Studio",
      desc: "Coordinates, ₹500–₹5,000 spend tiers & safety badges",
      href: "/partner/venue",
      icon: Store,
    },
    {
      label: "ROI Analytics",
      desc: "Footfall trends, repeat visits & commission retained",
      href: "/partner/analytics",
      icon: BarChart3,
    },
    {
      label: "Account & Notification Settings",
      desc: "Partner profile, password & alert toggles",
      href: "/partner/settings",
      icon: Settings,
    },
    {
      label: "Privacy & Active Sessions",
      desc: "Device sessions & export partner studio data",
      href: "/partner/privacy",
      icon: Lock,
    },
    {
      label: "Help, Checklists & Support",
      desc: "Partner FAQs, onboarding steps & support desk",
      href: "/partner/help",
      icon: HelpCircle,
    },
  ] as const;

  return (
    <div className="space-y-4">
      <div className="rounded-[20px] border border-[var(--pt-ink)] bg-[var(--pt-lime)] p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pt-ink)]">
          SIGNED IN PARTNER
        </p>
        <h2 className="mt-1 text-xl font-bold text-[var(--pt-ink)]">
          {roleMeta.label}
        </h2>
        <p className="mt-0.5 font-mono text-xs text-[var(--pt-ink)]/85">
          {session.userId} · {roleMeta.demoEmail}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-h-[76px] items-center gap-3.5 rounded-[18px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-4 transition-colors hover:bg-[var(--pt-sage)]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--pt-sage)] text-[var(--pt-ink)]">
                <Icon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--pt-ink)]">
                  {item.label}
                </p>
                <p className="text-xs text-[var(--pt-muted)]">{item.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function PartnerSettingsView() {
  const router = useRouter();
  const { session } = usePortalSession();
  const roleMeta = ROLE_META[session.role];

  const [profile, setProfile] = useState<PartnerAccountProfile>({
    displayName: session.displayName,
    email: roleMeta.demoEmail,
    phone: "+91 98450 22190",
  });
  const [prefs, setPrefs] = useState<PartnerNotificationPrefs>({
    voucherRedemptions: true,
    statementPayouts: true,
    badgeUpdates: true,
    weeklyRoiDigest: false,
  });
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<PartnerToast[]>([]);

  useEffect(() => {
    setProfile(readPartnerAccountProfile(session));
    setPrefs(readPartnerNotificationPrefs());
  }, [session]);

  const notify = (message: string) => {
    const id = `ts-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    writePartnerAccountProfile(profile);
    notify("Partner account details saved.");
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      setPwdError("New password must be at least 8 characters.");
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("Passwords do not match.");
      return;
    }
    setPwdError(null);
    setCurrentPwd("");
    setNewPwd("");
    setConfirmPwd("");
    notify("Password updated (demo mode verified).");
  };

  const togglePref = (key: keyof PartnerNotificationPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(writePartnerNotificationPrefs(next));
    notify("Notification preferences updated.");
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--pt-ink)] bg-[var(--pt-lime)] p-5">
        <div>
          <span className="inline-block rounded-full bg-[var(--pt-magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)]">
            {roleMeta.shortLabel}
          </span>
          <h2 className="mt-1.5 text-lg font-bold text-[var(--pt-ink)]">
            {profile.displayName}
          </h2>
          <p className="font-mono text-xs text-[var(--pt-ink)]/80">
            Session ID: {session.userId}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[var(--pt-white)] px-4 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-sage)]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>

      <form
        onSubmit={handleSaveAccount}
        className="space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6"
      >
        <h3 className="text-base font-bold text-[var(--pt-ink)]">
          Account Details
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs font-semibold">
            <span className="text-[var(--pt-muted)]">Contact Name</span>
            <input
              type="text"
              required
              value={profile.displayName}
              onChange={(e) =>
                setProfile((p) => ({ ...p, displayName: e.target.value }))
              }
              className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm text-[var(--pt-ink)]"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span className="text-[var(--pt-muted)]">Email</span>
            <input
              type="email"
              required
              value={profile.email}
              onChange={(e) =>
                setProfile((p) => ({ ...p, email: e.target.value }))
              }
              className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm text-[var(--pt-ink)]"
            />
          </label>
          <label className="space-y-1 text-xs font-semibold">
            <span className="text-[var(--pt-muted)]">Phone</span>
            <input
              type="tel"
              required
              value={profile.phone}
              onChange={(e) =>
                setProfile((p) => ({ ...p, phone: e.target.value }))
              }
              className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm text-[var(--pt-ink)]"
            />
          </label>
        </div>
        <button
          type="submit"
          className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--pt-lime)] px-5 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
        >
          Save Account Details
        </button>
      </form>

      {/* Notification Preferences */}
      <section className="space-y-3 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6">
        <h3 className="text-base font-bold text-[var(--pt-ink)]">
          Notification Preferences
        </h3>
        <div className="space-y-2">
          {(
            [
              [
                "voucherRedemptions",
                "Instant Voucher Redemptions",
                "Alert when front desk validates a 10% check-in discount.",
              ],
              [
                "statementPayouts",
                "NEFT Settlement Updates",
                "Monthly commission statement & payout confirmations.",
              ],
              [
                "badgeUpdates",
                "Badge Verification Status",
                "Admin approvals for Queer-Friendly and Date-Safe badges.",
              ],
              [
                "weeklyRoiDigest",
                "Weekly ROI Summary",
                "Digest of repeat couple visits & spend per table.",
              ],
            ] as const
          ).map(([key, title, desc]) => {
            const on = prefs[key];
            return (
              <button
                key={key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => togglePref(key)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-4 py-3 text-left hover:bg-[var(--pt-sage)]"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--pt-ink)]">
                    {title}
                  </p>
                  <p className="text-xs text-[var(--pt-muted)]">{desc}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
                    on
                      ? "bg-[var(--pt-lime)] text-[var(--pt-ink)]"
                      : "border border-[var(--pt-line)] bg-[var(--pt-sage)] text-[var(--pt-muted)]"
                  }`}
                >
                  {on ? "On" : "Off"}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Demo Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6"
      >
        <h3 className="text-base font-bold text-[var(--pt-ink)]">
          Change Password (Demo Mode)
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={currentPwd}
            onChange={(e) => setCurrentPwd(e.target.value)}
            className="min-h-[48px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm"
          />
          <input
            type="password"
            required
            placeholder="New password (min 8 chars)"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            className="min-h-[48px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirmPwd}
            onChange={(e) => setConfirmPwd(e.target.value)}
            className="min-h-[48px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-sm"
          />
        </div>
        {pwdError && (
          <p className="rounded-[12px] bg-[var(--pt-danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--pt-danger)]">
            {pwdError}
          </p>
        )}
        <button
          type="submit"
          className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-sage)] px-5 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
        >
          Update Password
        </button>
      </form>

      <PartnerToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

export function PartnerPrivacyView() {
  const { session } = usePortalSession();
  const [devices, setDevices] = useState<PartnerSessionDevice[]>([]);
  const [toasts, setToasts] = useState<PartnerToast[]>([]);

  useEffect(() => {
    setDevices(readPartnerSessions());
  }, []);

  const notify = (message: string) => {
    const id = `tp-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const handleSignOutOthers = () => {
    const next = writePartnerSessions(devices.filter((d) => d.current));
    setDevices(next);
    notify("Signed out all other partner sessions.");
  };

  const handleExportPartnerData = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: readPartnerAccountProfile(session),
      venues: getPartnerVenues(session),
      statements: getPartnerMonthlyStatements(session),
      notifications: readPartnerNotifications(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `date2-partner-export-${session.userId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported partner venue & statement archive.");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--pt-ink)]">
              Active Partner Sessions ({devices.length})
            </h2>
            <p className="text-xs text-[var(--pt-muted)]">
              Devices authenticated via HMAC partner session cookies.
            </p>
          </div>
          {devices.some((d) => !d.current) && (
            <button
              type="button"
              onClick={handleSignOutOthers}
              className="min-h-[44px] rounded-[12px] border border-[var(--pt-danger)] bg-[var(--pt-danger-soft)] px-4 text-xs font-bold text-[var(--pt-danger)]"
            >
              Sign out other sessions
            </button>
          )}
        </div>

        {devices.length === 0 ? (
          <PartnerEmptyState
            title="No active sessions"
            description="Sign back in to restore your current browser device."
          />
        ) : (
          <ul className="space-y-2.5">
            {devices.map((d) => (
              <li
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-3.5"
              >
                <div className="flex items-center gap-3">
                  <Monitor className="h-5 w-5 text-[var(--pt-blue)]" />
                  <div>
                    <p className="text-sm font-bold text-[var(--pt-ink)]">
                      {d.device}
                    </p>
                    <p className="text-xs text-[var(--pt-muted)]">
                      {d.location} · {d.lastActive}
                    </p>
                  </div>
                </div>
                {d.current && (
                  <span className="rounded-full bg-[var(--pt-lime)] px-3 py-1 text-xs font-bold text-[var(--pt-ink)]">
                    Current
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-lime-soft)] p-5 sm:p-6">
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[var(--pt-ink)]">
            Export My Partner Data
          </h2>
          <p className="text-xs text-[var(--pt-muted)]">
            Download a JSON bundle of your venue profiles, statements &amp; notification preferences.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportPartnerData}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[var(--pt-lime)] px-5 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
        >
          <Download className="h-4 w-4" />
          <span>Export My Data</span>
        </button>
      </section>

      <PartnerToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

const PARTNER_FAQS = [
  {
    q: "How is the 10% instant check-in discount funded?",
    a: "The diner receives 10% off at check-in when your staff validates a server-signed voucher code. Commission (10–15%) applies strictly to the discounted net spend.",
  },
  {
    q: "Why is my Queer-Friendly or Date-Safe badge read-only after verification?",
    a: "To preserve member trust, verified badges are sealed by Date² Trust & Safety after review. Partners can still submit declared -> pending updates anytime.",
  },
  {
    q: "When are monthly NEFT commission payouts reconciled?",
    a: "Statements lock on the 1st of every month and settle via NEFT on a T+2 banking schedule.",
  },
] as const;

export function PartnerHelpView() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [ticketRef, setTicketRef] = useState<string | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setTicketRef(`SUP-PRT-${String(Date.now()).slice(-4)}`);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Getting Started Checklist */}
      <section className="space-y-3 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-lime-soft)] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--pt-ink)]">
          Partner Getting-Started Checklist
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            "Complete 4-step Venue Studio profile",
            "Verify map coordinates inside your city polygon",
            "Declare Date-Safe & Queer-Friendly criteria",
            "Run a test redemption in Validator",
          ].map((step) => (
            <div
              key={step}
              className="flex items-center gap-2 rounded-[14px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pt-ink)]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pt-success)]" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="space-y-3 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--pt-ink)]">
            Partner Studio FAQs
          </h2>
          <button
            type="button"
            onClick={() => setPolicyOpen((o) => !o)}
            className="text-xs font-bold text-[var(--pt-blue)] hover:underline"
          >
            {policyOpen ? "Hide Venue Safety Policy" : "Read Venue Safety Policy →"}
          </button>
        </div>

        {policyOpen && (
          <div className="rounded-[14px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-4 text-xs leading-relaxed text-[var(--pt-ink)]">
            <p className="font-bold">Date² Partner Safe-Space &amp; Settlement Policy</p>
            <p className="mt-1 text-[var(--pt-muted)]">
              Verified Date-Safe venues maintain well-lit common seating, trained floor staff for SOS check-in support, zero harassment tolerance, and accurate POS check-in honoring 10% vouchers.
            </p>
          </div>
        )}

        <div className="space-y-2.5">
          {PARTNER_FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-4"
            >
              <p className="text-sm font-bold text-[var(--pt-ink)]">{item.q}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--pt-muted)]">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact Support Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[var(--pt-blue)]" />
          <h2 className="text-base font-bold text-[var(--pt-ink)]">
            Contact Partner Support
          </h2>
        </div>

        {ticketRef && (
          <div className="rounded-[14px] border border-[var(--pt-success)] bg-[var(--pt-success-soft)] px-4 py-3 text-xs font-semibold text-[var(--pt-success)]">
            Support request logged ({ticketRef}). City partnership ops responds within 4 business hours.
          </div>
        )}

        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g. POS tablet setup, NEFT payout question)"
          className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm text-[var(--pt-ink)]"
        />
        <textarea
          rows={3}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share details for our Bengaluru / Mumbai / Pune / Delhi NCR partner team..."
          className="w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-3.5 text-sm text-[var(--pt-ink)]"
        />
        <button
          type="submit"
          className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--pt-lime)] px-5 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
        >
          Send Support Request
        </button>
      </form>
    </div>
  );
}
