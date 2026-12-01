import { useState, type FormEvent } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Tabs,
} from '../components';
import { AppShell } from '../components/AppShell';
import { MOCK_CHATS, type ChatThread } from '../data/mockChats';

export function ChatPage() {
  const [threads, setThreads] = useState<ChatThread[]>(MOCK_CHATS);
  const [filter, setFilter] = useState('all');
  const [activeId, setActiveId] = useState<string>(MOCK_CHATS[0].id);
  const [draft, setDraft] = useState('');

  const filteredThreads = threads.filter((t) =>
    filter === 'unread' ? t.unreadCount > 0 : true
  );
  const activeThread =
    threads.find((t) => t.id === activeId) ?? filteredThreads[0] ?? null;

  const handleSelectThread = (id: string) => {
    setActiveId(id);
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unreadCount: 0 } : t))
    );
  };

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !activeThread) return;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              lastTime: 'Just now',
              messages: [
                ...t.messages,
                {
                  id: `local-${Date.now()}`,
                  sender: 'me',
                  text,
                  time: 'Just now',
                },
              ],
            }
          : t
      )
    );
    setDraft('');
  };

  return (
    <AppShell activeNav="chat">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-midnight-indigo sm:text-3xl">
              Chat
            </h1>
            <p className="mt-1 text-sm text-slate">
              Keep the conversation going with your matches.
            </p>
          </div>
          <Tabs
            items={[
              { id: 'all', label: 'All' },
              { id: 'unread', label: 'Unread' },
            ]}
            activeId={filter}
            onChange={setFilter}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <Card padding="none" className="overflow-hidden md:col-span-5 lg:col-span-4">
            {filteredThreads.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  title="No unread chats"
                  description="You're all caught up on your messages."
                />
              </div>
            ) : (
              <ul className="divide-y divide-border" aria-label="Conversations">
                {filteredThreads.map((thread) => {
                  const lastMessage = thread.messages[thread.messages.length - 1];
                  const isActive = activeThread?.id === thread.id;
                  return (
                    <li key={thread.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectThread(thread.id)}
                        className={[
                          'flex w-full items-start gap-3 p-4 text-left transition-colors duration-150',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo',
                          isActive ? 'bg-lavender-mist' : 'bg-white hover:bg-surface',
                        ].join(' ')}
                      >
                        <Avatar alt={thread.name} size="md" online={thread.online} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-bold text-midnight-indigo">
                              {thread.name}
                            </p>
                            <span className="shrink-0 text-xs text-muted">
                              {thread.lastTime}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-slate">
                              {lastMessage?.text}
                            </p>
                            {thread.unreadCount > 0 && (
                              <Badge variant="aqua">{thread.unreadCount}</Badge>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card padding="none" className="flex min-h-[420px] flex-col overflow-hidden md:col-span-7 lg:col-span-8">
            {activeThread ? (
              <>
                <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar alt={activeThread.name} size="sm" online={activeThread.online} />
                    <div>
                      <h2 className="text-base font-bold text-midnight-indigo">
                        {activeThread.name}
                      </h2>
                      <p className="text-xs text-slate">
                        {activeThread.online ? 'Active now' : 'Offline'}
                      </p>
                    </div>
                  </div>
                  <Badge>Matched</Badge>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-canvas p-5">
                  {activeThread.messages.map((msg) => {
                    const isMe = msg.sender === 'me';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={[
                            'max-w-xs rounded-xl px-4 py-2.5 text-sm sm:max-w-md',
                            isMe
                              ? 'bg-signature-violet text-white'
                              : 'border border-border bg-white text-ink',
                          ].join(' ')}
                        >
                          {msg.text}
                        </div>
                        <span className="mt-1 text-xs text-muted">{msg.time}</span>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-border bg-white p-4"
                >
                  <div className="flex-1">
                    <Input
                      aria-label="Write a message"
                      placeholder={`Message ${activeThread.name}...`}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                  </div>
                  <Button type="submit" variant="primary" disabled={!draft.trim()}>
                    Send
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-6">
                <EmptyState
                  title="Select a conversation"
                  description="Choose a match from the list to view and send messages."
                />
              </div>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
