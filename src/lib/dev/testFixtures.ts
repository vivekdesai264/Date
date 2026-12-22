import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  removeDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import { getUnmatchedStorageKey } from "@/lib/v2/date2V2State";
import { resetMockConversationStoreCache } from "@/services/chat/mockChatService";
import type { ChatConversation } from "@/services/chat/types";

const DEV_FIXTURES_BACKUP_KEY = "date2_v2_dev_fixtures_backup";

const DEV_FIXTURE_CONVERSATIONS: ChatConversation[] = [
  {
    id: "conv-maya",
    participant: {
      id: "cand-3",
      name: "Maya",
      age: 25,
      location: "Indiranagar, Bengaluru",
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
        senderId: "current-user",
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
        senderId: "current-user",
        content:
          "Hi Riya! Yes, always hunting for good espresso and street shots.",
        createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
        status: "sent",
      },
    ],
  },
];

function assertDevEnvironment(): boolean {
  if (process.env.NODE_ENV !== "development") {
    return false;
  }
  if (typeof window === "undefined") {
    return false;
  }
  return true;
}

/**
 * Loads explicit development-only test fixtures on demand.
 * Never executes automatically or in production builds.
 */
export function loadDevTestFixtures(): {
  ok: boolean;
  message: string;
} {
  if (!assertDevEnvironment()) {
    return {
      ok: false,
      message: "Dev test fixtures only run in development in a browser.",
    };
  }

  const existingChats = readDate2Storage<ChatConversation[] | null>(
    DATE2_STORAGE_KEYS.chats,
    null
  );
  const existingBackup = readDate2Storage<{ chats: ChatConversation[] | null } | null>(
    DEV_FIXTURES_BACKUP_KEY,
    null
  );
  if (!existingBackup) {
    writeDate2Storage(DEV_FIXTURES_BACKUP_KEY, { chats: existingChats });
  }

  removeDate2Storage(getUnmatchedStorageKey());
  writeDate2Storage(DATE2_STORAGE_KEYS.chats, DEV_FIXTURE_CONVERSATIONS);
  resetMockConversationStoreCache();

  return {
    ok: true,
    message:
      "Loaded development fixtures (Maya and Riya). Reload the page to view.",
  };
}

/**
 * Clears loaded development test fixtures and restores any pre-fixture chats backup.
 */
export function clearDevTestFixtures(): {
  ok: boolean;
  message: string;
} {
  if (!assertDevEnvironment()) {
    return {
      ok: false,
      message: "Dev test fixtures only run in development in a browser.",
    };
  }

  const backup = readDate2Storage<{ chats: ChatConversation[] | null } | null>(
    DEV_FIXTURES_BACKUP_KEY,
    null
  );

  if (backup && backup.chats !== null) {
    writeDate2Storage(DATE2_STORAGE_KEYS.chats, backup.chats);
  } else {
    removeDate2Storage(DATE2_STORAGE_KEYS.chats);
  }
  removeDate2Storage(DEV_FIXTURES_BACKUP_KEY);
  resetMockConversationStoreCache();

  return {
    ok: true,
    message:
      "Cleared development fixtures and restored prior chat state. Reload the page to apply.",
  };
}

export function registerDevFixturesOnWindow(): void {
  if (!assertDevEnvironment()) return;
  const win = window as Window & {
    __date2DevFixtures?: {
      load: typeof loadDevTestFixtures;
      clear: typeof clearDevTestFixtures;
    };
  };
  win.__date2DevFixtures = {
    load: loadDevTestFixtures,
    clear: clearDevTestFixtures,
  };
}
