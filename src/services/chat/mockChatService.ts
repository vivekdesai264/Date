import type {
  ChatConversation,
  ChatMessage,
  ChatService,
  ChatSocketConnection,
  ChatSocketHandlers,
  GameResultChatPayload,
  GetConversationsResponse,
  VanishToggleResponse,
  VcRequestPayload,
  VcRequestResponse,
} from "./types";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

const MOCK_CURRENT_USER_ID = "current-user";

const initialConversations: ChatConversation[] = [
  {
    id: "conv-maya",
    participant: {
      id: "cand-3",
      name: "Maya",
      age: 25,
      location: "Indiranagar, Bengaluru",
      verified: true,
      interests: ["Coffee", "Live music", "Indie films"],
    },
    lastMessage: "Have you been to the café in Indiranagar?",
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
    unreadCount: 1,
    vanishEnabled: false,
    messages: [
      {
        id: "msg-maya-1",
        conversationId: "conv-maya",
        senderId: "cand-3",
        senderName: "Maya",
        content: "Have you been to the café in Indiranagar?",
        createdAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
        status: "sent",
      },
      {
        id: "msg-maya-2",
        conversationId: "conv-maya",
        senderId: MOCK_CURRENT_USER_ID,
        content: "Not yet. Want to go this weekend?",
        createdAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
        status: "sent",
      },
    ],
  },
  {
    id: "conv-1",
    participant: {
      id: "match-1",
      name: "Riya",
      age: 25,
      location: "Bengaluru",
      verified: true,
      interests: ["Coffee", "Travelling", "Photography"],
    },
    lastMessage: "Have you tried any of the new indie cafes this week?",
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    unreadCount: 1,
    vanishEnabled: false,
    messages: [
      {
        id: "msg-101",
        conversationId: "conv-1",
        senderId: "match-1",
        senderName: "Riya",
        content: "Hey! Saw we both have Coffee and Photography on our profiles.",
        createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
        status: "sent",
      },
      {
        id: "msg-102",
        conversationId: "conv-1",
        senderId: MOCK_CURRENT_USER_ID,
        content:
          "Hi Riya! Yes, always hunting for good espresso and street shots.",
        createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
        status: "sent",
      },
      {
        id: "msg-103",
        conversationId: "conv-1",
        senderId: "match-1",
        senderName: "Riya",
        content: "Have you tried any of the new indie cafes this week?",
        createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
        status: "sent",
      },
    ],
  },
];

const globalForMockChat = globalThis as typeof globalThis & {
  __date2MockConversations?: ChatConversation[];
  __date2MockChatListeners?: Set<
    (event: Parameters<ChatSocketHandlers["onEvent"]>[0]) => void
  >;
};

function purgeExpiredMessages(conversations: ChatConversation[]): ChatConversation[] {
  const now = Date.now();
  return conversations.map((c) => {
    const filtered = (c.messages ?? []).filter((m) => {
      const exp = (m as ChatMessage & { expiresAt?: string }).expiresAt;
      if (!exp) return true;
      const ms = new Date(exp).getTime();
      return Number.isNaN(ms) || ms > now;
    });
    return { ...c, messages: filtered };
  });
}

function getConversationStore(): ChatConversation[] {
  if (!globalForMockChat.__date2MockConversations) {
    const saved = readDate2Storage<ChatConversation[] | null>(
      DATE2_STORAGE_KEYS.chats,
      null
    );
    if (saved && Array.isArray(saved) && saved.length > 0) {
      globalForMockChat.__date2MockConversations = purgeExpiredMessages(saved);
    } else {
      globalForMockChat.__date2MockConversations = initialConversations.map(
        (c) => ({
          ...c,
          messages: c.messages ? [...c.messages] : [],
        })
      );
    }
  }
  return globalForMockChat.__date2MockConversations;
}

function persistConversationStore(): void {
  if (globalForMockChat.__date2MockConversations) {
    writeDate2Storage(
      DATE2_STORAGE_KEYS.chats,
      globalForMockChat.__date2MockConversations
    );
  }
}

function getListeners(): Set<
  (event: Parameters<ChatSocketHandlers["onEvent"]>[0]) => void
> {
  if (!globalForMockChat.__date2MockChatListeners) {
    globalForMockChat.__date2MockChatListeners = new Set();
  }
  return globalForMockChat.__date2MockChatListeners;
}

export function clearMockEphemeralMessages(): void {
  const store = getConversationStore();
  for (const conv of store) {
    conv.vanishEnabled = false;
    conv.messages = (conv.messages ?? []).filter((m) => !m.isEphemeral);
  }
  persistConversationStore();
}

export function setMockConversationMuted(
  conversationId: string,
  muted: boolean
): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (conv) {
    conv.muted = muted;
    persistConversationStore();
  }
}

export function setMockConversationBlocked(
  conversationId: string,
  blocked: boolean
): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (conv) {
    conv.blocked = blocked;
    persistConversationStore();
  }
}

export function setMockConversationPinnedMessage(
  conversationId: string,
  pinnedMessageId: string | null
): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (conv) {
    conv.pinnedMessageId = pinnedMessageId;
    persistConversationStore();
  }
}

export function clearMockConversationMessages(conversationId: string): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (conv) {
    conv.messages = [];
    conv.pinnedMessageId = null;
    conv.lastMessage = "Chat cleared";
    persistConversationStore();
  }
}

const FLAGGED_KEYWORDS = [
  "hate",
  "idiot",
  "harass",
  "threat",
  "offensive",
] as const;

export function moderateChatContent(content: string): {
  content: string;
  isFlagged: boolean;
} {
  const lower = content.toLowerCase();
  const hit = FLAGGED_KEYWORDS.some((kw) => lower.includes(kw));
  if (!hit) {
    return { content, isFlagged: false };
  }
  return {
    content:
      "[Message removed by AI Moderation: Violates community safety guidelines]",
    isFlagged: true,
  };
}

// TODO(backend): POST /v1/chats/{id}/messages/delete-me
export function deleteMockMessagesForMe(
  conversationId: string,
  messageIds: string[]
): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (!conv) return;
  const idSet = new Set(messageIds);
  conv.messages = (conv.messages ?? []).filter((m) => !idSet.has(m.id));
  const latest = conv.messages[conv.messages.length - 1];
  conv.lastMessage = latest ? latest.content : "Say hello";
  persistConversationStore();
}

// TODO(backend): POST /v1/chats/{id}/messages/delete-everyone
export function deleteMockMessagesForEveryone(
  conversationId: string,
  messageIds: string[]
): void {
  const store = getConversationStore();
  const conv = store.find((c) => c.id === conversationId);
  if (!conv) return;
  const idSet = new Set(messageIds);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  conv.messages = (conv.messages ?? []).map((m) => {
    if (!idSet.has(m.id)) return m;
    const createdMs = m.createdAt ? new Date(m.createdAt).getTime() : nowMs;
    const within15m =
      m.senderId === MOCK_CURRENT_USER_ID &&
      !m.isDeletedForEveryone &&
      nowMs - createdMs <= 15 * 60 * 1000;
    if (!within15m) return m;
    return {
      ...m,
      content: "You deleted this message",
      isDeletedForEveryone: true,
      deletedAt: nowIso,
    };
  });
  const latest = conv.messages[conv.messages.length - 1];
  if (latest) {
    conv.lastMessage = latest.content;
  }
  persistConversationStore();
}

export function addMockConversationFromMatch(input: {
  participantId: string;
  name: string;
  age?: number;
  location?: string;
  interests?: string[];
}): ChatConversation {
  const store = getConversationStore();
  const existing = store.find(
    (c) => c.participant.id === input.participantId
  );
  if (existing) {
    return existing;
  }

  const created: ChatConversation = {
    id: `conv-${input.participantId}`,
    participant: {
      id: input.participantId,
      name: input.name,
      age: input.age,
      location: input.location,
      interests: input.interests,
    },
    lastMessage: "You matched! Say hello or start a game.",
    lastMessageAt: new Date().toISOString(),
    unreadCount: 0,
    vanishEnabled: false,
    messages: [],
  };

  store.unshift(created);
  persistConversationStore();
  return created;
}

export function postMockGameResultToChat(
  conversationId: string,
  result: GameResultChatPayload
): ChatMessage {
  const store = getConversationStore();
  const target = store.find((c) => c.id === conversationId) ?? store[0];

  const message: ChatMessage = {
    id: `msg-game-${Date.now()}`,
    conversationId: target.id,
    senderId: MOCK_CURRENT_USER_ID,
    content: `${result.gameName}: ${result.summary}`,
    type: "game_result",
    gameResult: result,
    createdAt: new Date().toISOString(),
    status: "sent",
  };

  target.messages = [...(target.messages ?? []), message];
  target.lastMessage = `${result.gameName} result shared`;
  target.lastMessageAt = message.createdAt;
  persistConversationStore();

  for (const listener of getListeners()) {
    listener({ type: "message", message });
  }

  return message;
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Isolated mock chat service for local frontend UI testing when the backend
 * chat API and WebSocket server are unavailable.
 */
export const mockChatService: ChatService = {
  mode: "mock",

  async getConversations(
    signal?: AbortSignal
  ): Promise<GetConversationsResponse> {
    await delay(200, signal);
    const store = getConversationStore();
    return {
      conversations: store.map((c) => ({
        ...c,
        messages: c.messages ? [...c.messages] : [],
      })),
      currentUserId: MOCK_CURRENT_USER_ID,
      isMockResponse: true,
    };
  },

  async toggleVanishMode(
    conversationId: string,
    enabled: boolean
  ): Promise<VanishToggleResponse> {
    await delay(220);
    const store = getConversationStore();
    const conv = store.find((c) => c.id === conversationId);
    if (conv) {
      conv.vanishEnabled = enabled;
      if (!enabled) {
        // Clear temporary vanish messages when Vanish Mode is turned off
        conv.messages = (conv.messages ?? []).filter((m) => !m.isEphemeral);
      }
      persistConversationStore();
    }

    return {
      conversationId,
      vanishEnabled: enabled,
      policyDescription:
        "Simulated Vanish Mode: temporary messages are cleared from client state when disabled or on logout.",
      message: enabled
        ? "Vanish Mode enabled in local test mode."
        : "Vanish Mode disabled and temporary messages cleared.",
      isMockResponse: true,
    };
  },

  async sendVcRequest(
    conversationId: string,
    payload: VcRequestPayload
  ): Promise<VcRequestResponse> {
    await delay(240);
    const callId = payload.callId ?? `mock-call-${Date.now()}`;
    const statusMap: Record<
      VcRequestPayload["action"],
      VcRequestResponse["status"]
    > = {
      initiate: "ringing",
      accept: "accepted",
      decline: "declined",
      end: "ended",
    };

    return {
      callId,
      conversationId,
      status: statusMap[payload.action],
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
      message: `Simulated video call ${payload.action} processed.`,
      isMockResponse: true,
    };
  },

  connectStream(handlers: ChatSocketHandlers): ChatSocketConnection {
    const listeners = getListeners();
    listeners.add(handlers.onEvent);

    const timers: ReturnType<typeof setTimeout>[] = [];
    let closed = false;

    handlers.onStatusChange("connecting");
    const openTimer = setTimeout(() => {
      if (!closed) {
        handlers.onStatusChange("connected");
      }
    }, 180);
    timers.push(openTimer);

    return {
      sendMessage: ({
        conversationId,
        content,
        clientMessageId,
        isEphemeral,
        type = "text",
        datePlan,
        photoDataUrl,
        attachmentName,
        meetupVenue,
        meetupTime,
        voiceUrl,
        voiceDurationSec,
        voiceBars,
        stickerId,
        replyToMessageId,
        replyToSenderName,
        replyToPreview,
      }) => {
        if (closed) return false;
        const store = getConversationStore();
        const conversation = store.find((c) => c.id === conversationId);
        if (!conversation) return false;

        const moderated =
          type === "text"
            ? moderateChatContent(content)
            : { content, isFlagged: false };

        const now = new Date().toISOString();
        const serverId = `msg-${Date.now()}`;
        const saved: ChatMessage = {
          id: serverId,
          clientMessageId,
          conversationId,
          senderId: MOCK_CURRENT_USER_ID,
          content: moderated.content,
          type,
          datePlan,
          photoDataUrl,
          attachmentName,
          meetupVenue,
          meetupTime,
          voiceUrl,
          voiceDurationSec,
          voiceBars,
          stickerId,
          isEphemeral: Boolean(isEphemeral),
          isFlagged: moderated.isFlagged,
          replyToMessageId,
          replyToSenderName,
          replyToPreview,
          createdAt: now,
          status: "sent",
        };
        conversation.messages = [...(conversation.messages ?? []), saved];
        if (!isEphemeral) {
          conversation.lastMessage =
            type === "date_plan" && datePlan
              ? `Shared date plan: ${datePlan.planTitle}`
              : type === "voice"
                ? `Voice message (${voiceDurationSec ?? 1}s)`
                : type === "photo"
                  ? moderated.content || "Sent a photo"
                  : type === "meetup"
                    ? `Meetup pin: ${meetupVenue ?? moderated.content}`
                    : moderated.content;
          conversation.lastMessageAt = now;
        }
        persistConversationStore();

        const ackTimer = setTimeout(() => {
          if (closed) return;
          handlers.onEvent({
            type: "message_ack",
            clientMessageId,
            messageId: serverId,
            createdAt: now,
          });
        }, 160);
        timers.push(ackTimer);

        // Simulate partner typing indicator + reply in mock test mode
        const typingStartTimer = setTimeout(() => {
          if (closed) return;
          handlers.onEvent({
            type: "typing",
            conversationId,
            userId: conversation.participant.id,
            userName: conversation.participant.name,
            isTyping: true,
          });
        }, 550);
        timers.push(typingStartTimer);

        const replyTimer = setTimeout(() => {
          if (closed) return;
          handlers.onEvent({
            type: "typing",
            conversationId,
            userId: conversation.participant.id,
            userName: conversation.participant.name,
            isTyping: false,
          });

          const replyTime = new Date().toISOString();
          const replyMsg: ChatMessage = {
            id: `msg-reply-${Date.now()}`,
            conversationId,
            senderId: conversation.participant.id,
            senderName: conversation.participant.name,
            content: isEphemeral
              ? "Got your temporary Vanish message! (Simulated reply)"
              : type === "date_plan"
                ? "That itinerary looks awesome — let's do it! (Simulated reply)"
                : type === "voice"
                  ? "Loved hearing your voice note! (Simulated reply)"
                  : type === "photo"
                    ? "Great photo! (Simulated reply)"
                    : type === "meetup"
                      ? "That meetup spot works for me! (Simulated reply)"
                      : "Thanks for messaging! (Simulated reply in local test mode)",
            type: "text",
            isEphemeral: Boolean(isEphemeral),
            createdAt: replyTime,
            status: "sent",
          };
          conversation.messages = [...(conversation.messages ?? []), replyMsg];
          if (!isEphemeral) {
            conversation.lastMessage = replyMsg.content;
            conversation.lastMessageAt = replyTime;
          }
          persistConversationStore();

          handlers.onEvent({ type: "message", message: replyMsg });
          handlers.onEvent({ type: "read", conversationId });
        }, 1800);
        timers.push(replyTimer);

        return true;
      },

      sendTyping: () => {
        // No-op in mock mode
      },

      sendVcSignal: () => true,

      markRead: (conversationId) => {
        const store = getConversationStore();
        const conversation = store.find((c) => c.id === conversationId);
        if (conversation) {
          conversation.unreadCount = 0;
          persistConversationStore();
        }
        handlers.onEvent({ type: "read", conversationId });
      },

      close: () => {
        closed = true;
        timers.forEach(clearTimeout);
        listeners.delete(handlers.onEvent);
        handlers.onStatusChange("disconnected");
      },
    };
  },
};
