"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Clock,
  Flag,
  Heart,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Send,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { prepareResizedChatPhoto } from "@/components/chat/PhotoAttachment";
import { ActiveFriendsRail } from "@/components/feed/ActiveFriendsRail";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import { DATE2_STORAGE_KEYS, readDate2Storage } from "@/lib/storage/date2Storage";
import {
  SEEDED_FEED_POSTS_V2,
  SEEDED_FEED_STORIES_V2,
  addSafetyReportV2,
  addUserPostV2,
  addUserStoryV2,
  deleteUserPostV2,
  deleteUserStoryV2,
  getEligibleCallConversations,
  hideFeedPostV2,
  pushNotificationV2,
  readBlockedUsersV2,
  readExpiredConversationsV2,
  readFeedBookmarksV2,
  readFeedLikesV2,
  readFeedRepliesV2,
  readFollowedHandlesV2,
  readHiddenFeedPostIdsV2,
  readUnmatchedRecordsV2,
  readUserPostsV2,
  readUserStoriesV2,
  toggleFollowedHandleV2,
  writeFeedBookmarksV2,
  writeFeedLikesV2,
  writeFeedRepliesV2,
  type FeedDemoPostV2,
  type FeedStoryV2,
  type UserUploadedPostV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

type FeedTabKey = "for_you" | "following" | "clips" | "saved";

interface UnifiedPost extends FeedDemoPostV2 {
  isOwn: boolean;
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function userPostToUnified(p: UserUploadedPostV2): UnifiedPost {
  return {
    id: p.id,
    userId: "self",
    author: p.author,
    handle: p.handle,
    avatarUrl: p.avatarUrl,
    subtitle: `${p.neighborhood ? `${p.neighborhood} · ` : ""}${formatRelativeTime(p.createdAt)}`,
    caption: p.caption,
    hashtags: p.hashtags,
    mediaUrl: p.mediaUrl,
    tab: "for_you",
    createdAt: p.createdAt,
    baseLikes: 0,
    baseShares: 0,
    isOwn: true,
  };
}

export function FeedViewV2() {
  const [activeTab, setActiveTab] = useState<FeedTabKey>("for_you");
  const [searchQuery, setSearchQuery] = useState("");
  const [userPosts, setUserPosts] = useState<UserUploadedPostV2[]>([]);
  const [userStories, setUserStories] = useState<FeedStoryV2[]>([]);
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<
    Record<string, { id: string; author: string; text: string }[]>
  >({});
  const [followed, setFollowed] = useState<string[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    handle: string;
    avatarUrl?: string;
  }>({ id: "self", name: "You", handle: "@you" });

  const [viewingStory, setViewingStory] = useState<FeedStoryV2 | null>(null);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyMediaUrl, setStoryMediaUrl] = useState<string | undefined>(
    undefined
  );
  const [storyError, setStoryError] = useState<string | null>(null);

  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [postCaption, setPostCaption] = useState("");
  const [postHashtags, setPostHashtags] = useState("#date2 #moments");
  const [postMediaUrl, setPostMediaUrl] = useState<string | undefined>(
    undefined
  );
  const [postError, setPostError] = useState<string | null>(null);

  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const [commentPost, setCommentPost] = useState<UnifiedPost | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [sharePost, setSharePost] = useState<UnifiedPost | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const postFileInputRef = useRef<HTMLInputElement | null>(null);
  const storyFileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const hydrate = useCallback(async () => {
    const authUser = readDate2Storage<AuthUser | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    const savedPhotos = readSavedProfilePhotos();
    const display =
      authUser?.username?.trim() ||
      authUser?.email?.split("@")[0] ||
      "You";
    setCurrentUser({
      id: authUser?.id ?? "self",
      name: display,
      handle: `@${display.toLowerCase().replace(/[^a-z0-9_]/g, "") || "you"}`,
      avatarUrl: savedPhotos[0],
    });

    setUserPosts(readUserPostsV2());
    setUserStories(readUserStoriesV2());
    setLikes(readFeedLikesV2());
    setBookmarks(readFeedBookmarksV2());
    setReplies(readFeedRepliesV2());
    setFollowed(readFollowedHandlesV2());
    setHiddenIds(readHiddenFeedPostIdsV2());

    try {
      const res = await chatService.getConversations();
      setConversations(
        getEligibleCallConversations(
          res.conversations,
          readBlockedUsersV2(),
          readExpiredConversationsV2(),
          readUnmatchedRecordsV2()
        )
      );
    } catch {
      setConversations([]);
    }
  }, []);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const allStories = useMemo<FeedStoryV2[]>(() => {
    const activeSeeded = SEEDED_FEED_STORIES_V2.filter(
      (s) => new Date(s.expiresAt).getTime() > Date.now()
    );
    return [...userStories, ...activeSeeded];
  }, [userStories]);

  const allPosts = useMemo<UnifiedPost[]>(() => {
    const own = userPosts.map(userPostToUnified);
    const seeded: UnifiedPost[] = SEEDED_FEED_POSTS_V2.map((p) => ({
      ...p,
      isOwn: false,
    }));
    const hiddenSet = new Set(hiddenIds);
    return [...own, ...seeded].filter((p) => !hiddenSet.has(p.id));
  }, [userPosts, hiddenIds]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPosts.filter((p) => {
      if (activeTab === "following") {
        if (!p.isOwn && !followed.includes(p.handle)) return false;
      } else if (activeTab === "clips") {
        if (p.tab !== "clips" && !p.isOwn) return false;
      } else if (activeTab === "saved") {
        if (!bookmarks[p.id]) return false;
      }
      if (!q) return true;
      return (
        p.author.toLowerCase().includes(q) ||
        p.caption.toLowerCase().includes(q) ||
        p.hashtags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [allPosts, activeTab, followed, bookmarks, searchQuery]);

  const handleToggleLike = (postId: string) => {
    const next = { ...likes, [postId]: !likes[postId] };
    setLikes(next);
    writeFeedLikesV2(next);
  };

  const handleToggleBookmark = (postId: string) => {
    const next = { ...bookmarks, [postId]: !bookmarks[postId] };
    setBookmarks(next);
    writeFeedBookmarksV2(next);
    showToast(next[postId] ? "Post saved" : "Removed from saved");
  };

  const handleReportPost = (post: UnifiedPost) => {
    // TODO(backend): POST /v1/feed/posts/:id/report
    addSafetyReportV2({
      id: `report-post-${post.id}`,
      partnerId: post.userId,
      partnerName: post.author,
      category: "Inappropriate content",
      details: `Feed post report: ${post.caption.slice(0, 80)}`,
      createdAt: new Date().toISOString(),
    });
    const nextHidden = hideFeedPostV2(post.id);
    setHiddenIds(nextHidden);
    setMenuPostId(null);
    showToast("Post reported and hidden from your feed");
  };

  const handleDeleteOwnPost = (postId: string) => {
    // TODO(backend): DELETE /v1/feed/posts/:id
    const next = deleteUserPostV2(postId);
    setUserPosts(next);
    setMenuPostId(null);
    showToast("Post deleted");
  };

  const handlePickPhoto = async (
    file: File | undefined,
    target: "post" | "story"
  ) => {
    if (!file) return;
    try {
      const prepared = await prepareResizedChatPhoto(file);
      if (target === "post") {
        setPostMediaUrl(prepared.dataUrl);
        setPostError(null);
      } else {
        setStoryMediaUrl(prepared.dataUrl);
        setStoryError(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not process image.";
      if (target === "post") setPostError(message);
      else setStoryError(message);
    }
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCaption = postCaption.trim();
    if (!cleanCaption && !postMediaUrl) {
      setPostError("Write a caption or attach a photo.");
      return;
    }
    const tags = postHashtags
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith("#") ? t : `#${t}`))
      .slice(0, 6);

    // TODO(backend): POST /v1/feed/posts
    const next = addUserPostV2({
      id: `user-post-${Date.now()}`,
      author: currentUser.name,
      handle: currentUser.handle,
      avatarUrl: currentUser.avatarUrl,
      caption: cleanCaption || "Shared a moment on Date²",
      hashtags: tags,
      mediaUrl: postMediaUrl,
      createdAt: new Date().toISOString(),
    });
    setUserPosts(next);
    setPostCaption("");
    setPostMediaUrl(undefined);
    setPostError(null);
    setPostComposerOpen(false);
    showToast("Posted to Feed");
  };

  const handleCreateStory = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = storyCaption.trim();
    if (!clean && !storyMediaUrl) {
      setStoryError("Add a moment caption or photo.");
      return;
    }
    const next = addUserStoryV2({
      userId: currentUser.id,
      username: currentUser.name,
      avatarUrl: storyMediaUrl ?? currentUser.avatarUrl,
      caption: clean || "My moment on Date²",
      mediaUrl: storyMediaUrl,
    });
    setUserStories(next);
    setStoryCaption("");
    setStoryMediaUrl(undefined);
    setStoryError(null);
    setStoryComposerOpen(false);
    showToast("Story posted · expires automatically after 24 hours");
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentPost) return;
    const clean = commentDraft.trim();
    if (!clean) return;
    // TODO(backend): POST /v1/feed/posts/:id/comments
    const currentList = replies[commentPost.id] ?? [];
    const next = {
      ...replies,
      [commentPost.id]: [
        ...currentList,
        {
          id: `comment-${Date.now()}`,
          author: currentUser.name,
          text: clean,
        },
      ],
    };
    setReplies(next);
    writeFeedRepliesV2(next);
    setCommentDraft("");
  };

  const handleShareToConversation = async (conv: ChatConversation) => {
    if (!sharePost) return;
    // TODO(backend): POST /v1/chat/conversations/:id/messages
    try {
      const conn = chatService.connectStream({
        onStatusChange: () => {},
        onEvent: () => {},
      });
      conn.sendMessage({
        conversationId: conv.id,
        content: `Shared from Feed (${sharePost.author}): "${sharePost.caption.slice(0, 120)}"`,
        clientMessageId: `cli-feed-${Date.now()}`,
        type: "text",
      });
      conn.close();
      pushNotificationV2({
        title: `Shared post with ${conv.participant.name}`,
        message: `"${sharePost.caption.slice(0, 60)}"`,
        category: "match",
        href: `/chats?id=${encodeURIComponent(conv.id)}`,
      });
      showToast(`Shared with ${conv.participant.name}`);
      setSharePost(null);
    } catch {
      showToast("Unable to share to chat right now");
    }
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="feed"
        topBarTitle="Feed"
        eyebrow="COMMUNITY"
        title="Feed & Moments"
        subtitle="Share moments, follow matches, and discover stories that expire in 24 hours."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search posts, tags, or people..."
        headerRightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStoryComposerOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            >
              <Clock className="h-4 w-4 text-[var(--d2-blue)]" />
              <span>Add Story (24h)</span>
            </button>
            <button
              type="button"
              onClick={() => setPostComposerOpen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
            >
              <Plus className="h-4 w-4" />
              <span>New Post</span>
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {statusNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {statusNotice}
            </div>
          )}

          {/* Stories / Moments Rail */}
          <section
            aria-label="Stories and moments"
            className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-3.5 sm:p-4"
          >
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-ink)]">
                STORIES &amp; MOMENTS (24H)
              </p>
              <span className="text-[11px] text-[var(--d2-muted)]">
                {allStories.length} active
              </span>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setStoryComposerOpen(true)}
                className="flex min-h-[48px] w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1.5 text-center transition-colors hover:bg-[var(--d2-muted-fill)]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--d2-blue)] bg-[var(--d2-pale-lime)] text-[var(--d2-ink)]">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                  Your Story
                </span>
              </button>

              {allStories.map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setViewingStory(story)}
                  className="flex min-h-[48px] w-[76px] shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1.5 text-center transition-colors hover:bg-[var(--d2-muted-fill)]"
                >
                  <div className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-[var(--d2-lime)] bg-[var(--d2-muted-fill)]">
                    {story.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={story.avatarUrl}
                        alt={story.username}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-sm font-bold text-[var(--d2-ink)]">
                        {story.username.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    {story.isLive && (
                      <span className="absolute bottom-0 inset-x-0 bg-[var(--d2-danger)] text-center text-[9px] font-bold text-white">
                        LIVE
                      </span>
                    )}
                  </div>
                  <span className="w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                    {story.username}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Active Friends / Matches Rail */}
          <ActiveFriendsRail />

          {/* Sub-navigation Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: "for_you", label: "For you" },
                { key: "following", label: "Following" },
                { key: "clips", label: "Clips" },
                { key: "saved", label: "Saved" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`min-h-[44px] rounded-full px-4 text-xs font-bold transition-colors ${
                    active
                      ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Posts Grid / Stream */}
          {visiblePosts.length === 0 ? (
            <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                No posts in this view yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs text-[var(--d2-muted)]">
                Share your first moment on Date² or switch back to For you.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPostComposerOpen(true)}
                  className="min-h-[44px] rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)]"
                >
                  Create Post
                </button>
                {activeTab !== "for_you" && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("for_you")}
                    className="min-h-[44px] rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--d2-ink)]"
                  >
                    View For you
                  </button>
                )}
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {visiblePosts.map((post) => {
                const liked = Boolean(likes[post.id]);
                const saved = Boolean(bookmarks[post.id]);
                const isFollowing = followed.includes(post.handle);
                const postReplies = replies[post.id] ?? [];
                const likeCount = post.baseLikes + (liked ? 1 : 0);

                return (
                  <article
                    key={post.id}
                    className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                  >
                    <div>
                      {/* Post Header */}
                      <div className="flex items-center justify-between gap-2 p-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[var(--d2-muted-fill)]">
                            {post.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={post.avatarUrl}
                                alt={post.author}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-sm font-bold">
                                {post.author.slice(0, 1).toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--d2-ink)]">
                              {post.author}
                            </p>
                            <p className="truncate text-xs text-[var(--d2-muted)]">
                              {post.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="relative flex shrink-0 items-center gap-1.5">
                          {!post.isOwn && (
                            <button
                              type="button"
                              onClick={() =>
                                setFollowed(toggleFollowedHandleV2(post.handle))
                              }
                              className={`min-h-[38px] rounded-full px-3.5 text-xs font-bold transition-colors ${
                                isFollowing
                                  ? "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                                  : "bg-[var(--d2-ink)] text-[var(--d2-card)]"
                              }`}
                            >
                              {isFollowing ? "Following" : "Follow"}
                            </button>
                          )}

                          <button
                            type="button"
                            aria-label={`Post options for ${post.author}`}
                            onClick={() =>
                              setMenuPostId((m) => (m === post.id ? null : post.id))
                            }
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {menuPostId === post.id && (
                            <div
                              role="menu"
                              className="absolute right-0 top-12 z-20 w-48 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-1.5 shadow-xl"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  handleToggleBookmark(post.id);
                                  setMenuPostId(null);
                                }}
                                className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-3 text-left text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                              >
                                <Bookmark className="h-4 w-4" />
                                <span>{saved ? "Unsave Post" : "Save Post"}</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setSharePost(post);
                                  setMenuPostId(null);
                                }}
                                className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-3 text-left text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                              >
                                <Share2 className="h-4 w-4" />
                                <span>Share to Chat</span>
                              </button>
                              {post.isOwn ? (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleDeleteOwnPost(post.id)}
                                  className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-3 text-left text-xs font-semibold text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]"
                                >
                                  <Trash2 className="h-4 w-4" />
                                  <span>Delete Post</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => handleReportPost(post)}
                                  className="flex min-h-[44px] w-full items-center gap-2 rounded-[10px] px-3 text-left text-xs font-semibold text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]"
                                >
                                  <Flag className="h-4 w-4" />
                                  <span>Report Post</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Caption & Hashtags */}
                      <div className="space-y-2 px-4 pb-3">
                        <p className="text-sm leading-relaxed text-[var(--d2-ink)]">
                          {post.caption}
                        </p>
                        {post.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {post.hashtags.map((tag) => (
                              <span
                                key={tag}
                                className="text-xs font-semibold text-[var(--d2-blue)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Media */}
                      {post.mediaUrl && (
                        <div className="aspect-[16/10] w-full overflow-hidden bg-[var(--d2-muted-fill)]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.mediaUrl}
                            alt={`Post by ${post.author}`}
                            onDoubleClick={() => {
                              if (!liked) handleToggleLike(post.id);
                            }}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                    </div>

                    {/* Engagement Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--d2-hairline)] px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(post.id)}
                          aria-pressed={liked}
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold transition-colors ${
                            liked
                              ? "bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]"
                              : "text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${liked ? "fill-current" : ""}`}
                          />
                          <span className="tabular-nums">{likeCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setCommentPost(post)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span className="tabular-nums">
                            {postReplies.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSharePost(post)}
                          aria-label="Share post to chat"
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                        >
                          <Share2 className="h-4 w-4" />
                          <span className="tabular-nums">{post.baseShares}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(post.id)}
                        aria-pressed={saved}
                        aria-label={saved ? "Unsave post" : "Save post"}
                        className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold ${
                          saved
                            ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                            : "text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)]"
                        }`}
                      >
                        <Bookmark className="h-4 w-4" />
                        <span>{saved ? "Saved" : "Save"}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Story Viewer Modal */}
        {viewingStory && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Story from ${viewingStory.username}`}
            onClick={() => setViewingStory(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--d2-hairline)] p-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 overflow-hidden rounded-full bg-[var(--d2-muted-fill)]">
                    {viewingStory.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={viewingStory.avatarUrl}
                        alt={viewingStory.username}
                        className="h-full w-full object-cover object-top"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-xs font-bold">
                        {viewingStory.username.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{viewingStory.username}</p>
                    <p className="text-[11px] text-[var(--d2-muted)]">
                      Expires 24h after posting
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {viewingStory.isCurrentUser && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserStories(deleteUserStoryV2(viewingStory.id));
                        setViewingStory(null);
                        showToast("Story removed");
                      }}
                      aria-label="Delete your story"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-danger-soft)] text-[var(--d2-danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingStory(null)}
                    aria-label="Close story"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(viewingStory.mediaUrl || viewingStory.avatarUrl) && (
                <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--d2-muted-fill)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={viewingStory.mediaUrl ?? viewingStory.avatarUrl}
                    alt={viewingStory.username}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="p-5">
                <p className="text-sm leading-relaxed">{viewingStory.caption}</p>
              </div>
            </div>
          </div>
        )}

        {/* New Post Composer Modal */}
        {postComposerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create feed post"
            onClick={() => setPostComposerOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold">Share a Post</h2>
                <button
                  type="button"
                  onClick={() => setPostComposerOpen(false)}
                  aria-label="Close post composer"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {postError && (
                <div
                  role="alert"
                  className="rounded-[12px] bg-[var(--d2-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--d2-danger)]"
                >
                  {postError}
                </div>
              )}

              <form onSubmit={handleCreatePost} className="space-y-3">
                <textarea
                  rows={3}
                  value={postCaption}
                  onChange={(e) => setPostCaption(e.target.value)}
                  placeholder="Share a favorite spot, date idea, or moment..."
                  maxLength={320}
                  className="w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:outline-none"
                />
                <input
                  type="text"
                  value={postHashtags}
                  onChange={(e) => setPostHashtags(e.target.value)}
                  placeholder="#coffee #weekend"
                  className="min-h-[44px] w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs text-[var(--d2-ink)] focus:outline-none"
                />

                <input
                  ref={postFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    void handlePickPhoto(e.target.files?.[0], "post");
                    e.target.value = "";
                  }}
                  className="hidden"
                />

                {postMediaUrl && (
                  <div className="relative overflow-hidden rounded-[12px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={postMediaUrl}
                      alt="Selected post attachment"
                      className="max-h-48 w-full object-cover"
                    />
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => postFileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 text-xs font-semibold"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span>{postMediaUrl ? "Change Photo" : "Add Photo"}</span>
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] flex-1 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                  >
                    Publish Post
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Story Composer Modal */}
        {storyComposerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add 24 hour story"
            onClick={() => setStoryComposerOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold">Post a 24h Story</h2>
                  <p className="text-xs text-[var(--d2-muted)]">
                    Disappears automatically after 24 hours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setStoryComposerOpen(false)}
                  aria-label="Close story composer"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {storyError && (
                <div
                  role="alert"
                  className="rounded-[12px] bg-[var(--d2-danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--d2-danger)]"
                >
                  {storyError}
                </div>
              )}

              <form onSubmit={handleCreateStory} className="space-y-3">
                <textarea
                  rows={2}
                  value={storyCaption}
                  onChange={(e) => setStoryCaption(e.target.value)}
                  placeholder="What are you up to right now?"
                  maxLength={180}
                  className="w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:outline-none"
                />
                <input
                  ref={storyFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    void handlePickPhoto(e.target.files?.[0], "story");
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                {storyMediaUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={storyMediaUrl}
                    alt="Story preview"
                    className="max-h-44 w-full rounded-[12px] object-cover"
                  />
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => storyFileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 text-xs font-semibold"
                  >
                    <ImagePlus className="h-4 w-4" />
                    <span>{storyMediaUrl ? "Change Photo" : "Add Photo"}</span>
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] flex-1 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                  >
                    Post Story (24h)
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Comments Sheet Modal */}
        {commentPost && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Comments on ${commentPost.author}'s post`}
            onClick={() => setCommentPost(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[80dvh] w-full max-w-md flex-col rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--d2-hairline)] p-4">
                <h2 className="text-base font-bold">
                  Comments ({(replies[commentPost.id] ?? []).length})
                </h2>
                <button
                  type="button"
                  onClick={() => setCommentPost(null)}
                  aria-label="Close comments"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {(replies[commentPost.id] ?? []).length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--d2-muted)]">
                    No comments yet. Start the conversation below.
                  </p>
                ) : (
                  (replies[commentPost.id] ?? []).map((reply) => (
                    <div
                      key={reply.id}
                      className="rounded-[12px] bg-[var(--d2-muted-fill)] px-3.5 py-2.5"
                    >
                      <p className="text-xs font-bold">{reply.author}</p>
                      <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                        {reply.text}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={handleAddComment}
                className="flex items-center gap-2 border-t border-[var(--d2-hairline)] p-3"
              >
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Write a comment..."
                  className="min-h-[44px] min-w-0 flex-1 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-sm focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Submit comment"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Share to Chat Modal */}
        {sharePost && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share post to chat"
            onClick={() => setSharePost(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm space-y-3 rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold">Share to Chat</h2>
                <button
                  type="button"
                  onClick={() => setSharePost(null)}
                  aria-label="Close share dialog"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {conversations.length === 0 ? (
                <div className="space-y-3 rounded-[14px] bg-[var(--d2-muted-fill)] p-4 text-center">
                  <p className="text-xs text-[var(--d2-muted)]">
                    No active matches available to share with yet.
                  </p>
                  <Link
                    href="/home"
                    onClick={() => setSharePost(null)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)]"
                  >
                    Discover Matches
                  </Link>
                </div>
              ) : (
                <ul className="max-h-64 space-y-2 overflow-y-auto">
                  {conversations.map((conv) => (
                    <li key={conv.id}>
                      <button
                        type="button"
                        onClick={() => void handleShareToConversation(conv)}
                        className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 py-2 text-left hover:bg-[var(--d2-pale-lime)]"
                      >
                        <span className="truncate text-sm font-semibold">
                          {conv.participant.name}
                        </span>
                        <Send className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
