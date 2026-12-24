"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Gamepad2, MessageCircle, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  getEligibleCallConversations,
  readBlockedUsersV2,
  readExpiredConversationsV2,
  readUnmatchedRecordsV2,
} from "@/lib/v2/date2V2State";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

/**
 * Active Friends / Connections Rail built strictly from real eligible matches
 * (blocked, expired, and unmatched contacts are excluded; no invented online status).
 */
export function ActiveFriendsRail() {
  const router = useRouter();
  const [matches, setMatches] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ChatConversation | null>(null);

  const loadMatches = useCallback(async () => {
    setLoading(true);
    try {
      // TODO(backend): GET /v1/matches/active
      const res = await chatService.getConversations();
      const eligible = getEligibleCallConversations(
        res.conversations,
        readBlockedUsersV2(),
        readExpiredConversationsV2(),
        readUnmatchedRecordsV2()
      );
      setMatches(eligible);
    } catch {
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMatches();
  }, [loadMatches]);

  return (
    <section
      aria-label="Matched connections"
      className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-3.5 sm:p-4"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[var(--d2-blue)]" />
          <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-ink)]">
            MATCHED CONNECTIONS
          </h2>
          <span className="rounded-full bg-[var(--d2-pale-lime)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
            {matches.length}
          </span>
        </div>
        <span className="text-[11px] text-[var(--d2-muted)]">
          Tap a match to connect
        </span>
      </div>

      {loading ? (
        <p className="py-2 text-xs text-[var(--d2-muted)]">
          Loading active matches...
        </p>
      ) : matches.length === 0 ? (
        <p className="rounded-[12px] bg-[var(--d2-muted-fill)] px-3.5 py-2.5 text-xs text-[var(--d2-muted)]">
          No active matches yet. Like someone on Match to start a thread.
        </p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {matches.map((conv) => {
            const p = conv.participant;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelected(conv)}
                className="flex min-h-[48px] w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1.5 text-center transition-colors hover:bg-[var(--d2-muted-fill)]"
              >
                <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[var(--d2-lime)] bg-[var(--d2-muted-fill)]">
                  {p.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.photoUrl}
                      alt={p.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-sm font-bold text-[var(--d2-ink)]">
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                  {p.name.split(" ")[0]}
                </span>
                <span className="w-full truncate text-[10px] text-[var(--d2-muted)]">
                  {p.interests?.[0] ?? "Matched"}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick actions for ${selected.participant.name}`}
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-[var(--d2-muted-fill)]">
                  {selected.participant.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.participant.photoUrl}
                      alt={selected.participant.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-base font-bold">
                      {selected.participant.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold">
                    {selected.participant.name}
                    {selected.participant.age
                      ? `, ${selected.participant.age}`
                      : ""}
                  </h3>
                  <p className="truncate text-xs text-[var(--d2-muted)]">
                    {selected.participant.location ?? "Active match"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close match quick actions"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const convId = selected.id;
                  setSelected(null);
                  router.push(`/chats?id=${encodeURIComponent(convId)}`);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] px-4 text-sm font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Open Chat</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const convId = selected.id;
                  setSelected(null);
                  router.push(`/icebreakers?convId=${encodeURIComponent(convId)}`);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 text-sm font-semibold text-[var(--d2-ink)] hover:opacity-90"
              >
                <Gamepad2 className="h-4 w-4 text-[var(--d2-blue)]" />
                <span>Play an Icebreaker Game</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
