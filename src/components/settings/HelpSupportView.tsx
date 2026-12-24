"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  LifeBuoy,
  PhoneCall,
  Send,
  ShieldAlert,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  addHelpTicketV2,
  readHelpTicketsV2,
  type HelpTicketV2,
} from "@/lib/v2/date2V2State";

const FAQ_ITEMS: readonly { q: string; a: string }[] = [
  {
    q: "How does Companion Safety Escrow work on the web demo?",
    a: "Companion bookings and escrow holds in this build run as local Demo records in your browser so you can preview the workflow end to end. No real money is charged or held.",
  },
  {
    q: "How does verification work in this web app?",
    a: "Your verification flow checks steps locally in your browser session (and never stores companion KYC document images or ID numbers in localStorage).",
  },
  {
    q: "How do I pause discovery or block someone?",
    a: "Open Privacy & safety (/privacy) or use the chat tools sheet to mute, block, report, or unmatch. Unmatched and blocked contacts are hidden from Chats and Video Call.",
  },
  {
    q: "How do subscription plans and Demo passes work?",
    a: "Plans (Free, Basic, Pro) and passes on Subscription & Billing update your local preview state only. Payments are currently disabled (Demo mode).",
  },
];

function formatTicketTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Saved";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function HelpSupportView() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [tickets, setTickets] = useState<HelpTicketV2[]>([]);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setTickets(readHelpTicketsV2());
  }, []);

  const handleSaveTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();
    if (!cleanSubject || !cleanMessage) {
      setFormError("Please enter both a subject and details for your note.");
      return;
    }

    const result = addHelpTicketV2({
      subject: cleanSubject,
      message: cleanMessage,
    });
    if (!result.saved) {
      setFormError(
        "Unable to save support note because browser storage is full."
      );
      return;
    }

    setTickets(result.tickets);
    setSubject("");
    setMessage("");
    setFormError(null);
    setFormNotice(
      "Saved on this device (not sent). There is no backend support inbox connected yet."
    );
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="Help & safety"
        eyebrow="SUPPORT & TRUST"
        title="Help & safety"
        subtitle="Safety contacts, web FAQs, and local support notes."
        backHref="/profile/settings"
      >
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* Left column: Emergency Safety + FAQs */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <section className="rounded-[20px] border border-[var(--d2-danger)]/40 bg-[var(--d2-danger-soft)] p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-card)] text-[var(--d2-danger)]">
                    <ShieldAlert className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--d2-ink)]">
                      Urgent Safety Help
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                      Date² does not alert emergency services or dispatch help for
                      you automatically. If you are in danger, contact local
                      emergency responders directly or reach out to{" "}
                      <span className="font-semibold text-[var(--d2-ink)]">
                        safety@date2.app
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <a
                  href="tel:112"
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] bg-[var(--d2-danger)] px-4 text-xs font-bold text-white hover:opacity-90"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>Call 112</span>
                </a>
              </div>
            </section>

            <section className="space-y-2.5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--d2-blue)]" />
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Frequently asked questions
                </h2>
              </div>

              <div className="space-y-2">
                {FAQ_ITEMS.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={faq.q}
                      className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() =>
                          setOpenFaqIndex(isOpen ? null : idx)
                        }
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-bold text-[var(--d2-ink)]"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="border-t border-[var(--d2-hairline)] px-4 py-3 text-xs leading-relaxed text-[var(--d2-muted)]">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right column: Local Support Tickets (Saved on device, not sent) */}
          <div className="min-w-0 space-y-5 lg:col-span-6">
            <section className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center gap-2">
                <LifeBuoy className="h-4 w-4 text-[var(--d2-blue)]" />
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Draft a support note
                </h2>
              </div>

              <div className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-3.5 py-2.5 text-xs text-[var(--d2-pale-lime-ink)]">
                Notes submitted here are <strong>saved on this device only and not sent</strong> to a live support server.
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--d2-danger)]"
                >
                  {formError}
                </div>
              )}

              {formNotice && (
                <div
                  role="status"
                  className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 py-2.5 text-xs font-semibold text-[var(--d2-ink)]"
                >
                  {formNotice}
                </div>
              )}

              <form onSubmit={handleSaveTicket} className="space-y-3">
                <div>
                  <label
                    htmlFor="d2-help-subject"
                    className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
                  >
                    Subject or category
                  </label>
                  <input
                    id="d2-help-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Account verification question"
                    maxLength={100}
                    className="min-h-[44px] w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:border-[var(--d2-ink)] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="d2-help-message"
                    className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
                  >
                    Details
                  </label>
                  <textarea
                    id="d2-help-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe what happened..."
                    maxLength={800}
                    className="w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3.5 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:border-[var(--d2-ink)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                >
                  <Send className="h-4 w-4" />
                  <span>Save support note on device (not sent)</span>
                </button>
              </form>
            </section>

            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Saved support notes
                </h2>
                <span className="text-xs font-medium text-[var(--d2-muted)]">
                  {tickets.length} saved
                </span>
              </div>

              {tickets.length === 0 ? (
                <p className="rounded-[12px] bg-[var(--d2-muted-fill)] px-4 py-3 text-xs text-[var(--d2-muted)]">
                  No support notes saved on this device yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {tickets.map((ticket) => (
                    <li
                      key={ticket.id}
                      className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-[var(--d2-ink)]">
                          {ticket.subject}
                        </p>
                        <span className="rounded-full bg-[var(--d2-warning-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--d2-warning)]">
                          Saved on this device · Not sent
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--d2-muted)]">
                        {ticket.message}
                      </p>
                      <p className="mt-1.5 text-[11px] tabular-nums text-[var(--d2-muted)]">
                        {formatTicketTime(ticket.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
