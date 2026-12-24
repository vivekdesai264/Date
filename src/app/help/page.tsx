"use client";

import React, { useEffect, useState } from "react";
import { ChevronDown, PhoneCall, ShieldAlert } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  readHelpTicketsV2,
  submitDemoHelpTicketV2,
  type HelpTicketV2,
} from "@/services/settings/settingsService";

const FAQS = [
  {
    q: "How does Companion Safety Escrow work?",
    a: "In live production, payment is held in escrow and released after OTP/QR check-in at a public venue. In this frontend demo, escrow states are simulated locally with no real payments.",
  },
  {
    q: "Is my facial biometric data saved permanently?",
    a: "We strip EXIF metadata and evaluate frames transiently in browser memory. No biometric templates are uploaded in local demo mode.",
  },
  {
    q: "How does Mutual Video Consent work?",
    a: "Before a video call starts, you confirm consent and camera/mic permissions only begin when tapped.",
  },
  {
    q: "How do I manage my subscription selection?",
    a: "Open Subscription & Billing from the rail or Settings to switch or clear preview selections.",
  },
] as const;

export default function HelpPage() {
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [tickets, setTickets] = useState<HelpTicketV2[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setTickets(readHelpTicketsV2());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !details.trim()) {
      setError("Please fill in both a subject and message details.");
      return;
    }
    setError(null);
    const next = submitDemoHelpTicketV2(subject, details);
    setTickets(next);
    setSubject("");
    setDetails("");
    setNotice("Ticket saved on this device (Demo — not sent to server).");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="Help & safety"
        eyebrow="SUPPORT & TRUST"
        title="Help & safety"
        subtitle="Safety resources, FAQs, and local demo support notes."
        backHref="/profile/settings"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {/* Emergency Helpline Card */}
          <section className="flex flex-col gap-4 rounded-[20px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-[var(--d2-danger)]" />
              <div>
                <h2 className="text-sm font-bold text-[var(--d2-ink)]">
                  Emergency Helpline (112)
                </h2>
                <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                  In immediate danger, call local emergency services directly.
                  Date² web demo does not contact authorities automatically.
                </p>
              </div>
            </div>
            <a
              href="tel:112"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-danger)] px-4 text-xs font-bold text-[var(--d2-on-dark)]"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Call 112</span>
            </a>
          </section>

          {/* FAQs */}
          <section className="space-y-2.5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
              Frequently Asked Questions
            </h2>
            {FAQS.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--d2-ink)]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="border-t border-[var(--d2-hairline)] px-4 py-3 text-xs leading-relaxed text-[var(--d2-muted)]">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </section>

          {/* Local Demo Support Ticket Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5"
          >
            <div>
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                Log a Support Note
              </h2>
              <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                No backend is connected. Notes saved here stay on this device
                only (&ldquo;Saved locally — not sent&rdquo;).
              </p>
            </div>

            {notice && (
              <div
                role="status"
                className="rounded-[12px] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
              >
                {notice}
              </div>
            )}
            {error && (
              <p className="text-xs font-semibold text-[var(--d2-danger)]">
                {error}
              </p>
            )}

            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject or category"
              className="date2-input-base"
            />
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="How can our team help you?"
              className="date2-input-base min-h-[88px] resize-y"
            />
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center justify-center rounded-[12px] bg-[var(--d2-lime)] px-5 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
            >
              Save Ticket Locally (Not Sent)
            </button>
          </form>

          {tickets.length > 0 && (
            <section className="space-y-2.5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <h3 className="text-sm font-bold text-[var(--d2-ink)]">
                Saved Local Tickets ({tickets.length})
              </h3>
              <ul className="space-y-2">
                {tickets.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--d2-ink)]">
                        {t.subject}
                      </span>
                      <span className="rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--d2-pale-lime-ink)]">
                        {t.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[var(--d2-muted)]">{t.details}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
