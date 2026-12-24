"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Flag,
  Heart,
  ImagePlus,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ProfileAvatar } from "@/components/home/ProfileAvatar";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import { DATE2_STORAGE_KEYS, readDate2Storage } from "@/lib/storage/date2Storage";
import {
  addSafetyReportV2,
  addUserPostV2,
  deleteUserPostV2,
  readBlockedUsersV2,
  readFeedBookmarksV2,
  readFeedLikesV2,
  readFeedRepliesV2,
  readFollowedHandlesV2,
  readUserPostsV2,
  toggleFollowedHandleV2,
  writeFeedBookmarksV2,
  writeFeedLikesV2,
  writeFeedRepliesV2,
  writePendingChatDraftV2,
  type UserUploadedPostV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import { chatService, type ChatConversation } from "@/services/chat/chatService";
import {
  DEFAULT_COMMUNITY_POSTS_V2,
  addFeedStoryV2,
  deleteFeedStoryV2,
  readFeedStoriesV2,
  type CommunityFeedPostV2,
  type FeedStoryV2,
} from "@/services/feed/feedService";

type FeedTab = "for_you" | "following" | "moments";

async function resizeImageToDataUrl(file: File, maxDim = 960): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMin < 60) return `${diffMin}m ago`;
  const hrs = Math.round(diffMin / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function FeedViewV2() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FeedTab>("for_you");
  const [stories, setStories] = useState<FeedStoryV2[]>([]);
  const [userPosts, setUserPosts] = useState<UserUploadedPostV2[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [onlyActiveFriends, setOnlyActiveFriends] = useState(false);

  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [replies, setReplies] = useState<
    Record<string, { id: string; author: string; text: string }[]>
  >({});
  const [followedHandles, setFollowedHandles] = useState<string[]>([]);

  const [selfName, setSelfName] = useState("You");
  const [selfHandle, setSelfHandle] = useState("@you");
  const [selfPhotoUrl, setSelfPhotoUrl] = useState<string | undefined>(
    undefined
  );

  // Composer state
  const [caption, setCaption] = useState("");
  const [postImageUrl, setPostImageUrl] = useState<string | undefined>(
    undefined
  );
  const [composerError, setComposerError] = useState<string | null>(null);
  const postFileInputRef = useRef<HTMLInputElement | null>(null);

  // Active Story Viewer & Creator
  const [viewingStory, setViewingStory] = useState<FeedStoryV2 | null>(null);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaption, setStoryCaption] = useState("");
  const [storyMediaUrl, setStoryMediaUrl] = useState<string | undefined>(
    undefined
  );
  const storyFileRef = useRef<HTMLInputElement | null>(null);

  // Post Comments, Share & Report Dialogs
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(
    null
  );
  const [commentDraft, setCommentDraft] = useState("");
  const [reportTargetPost, setReportTargetPost] =
    useState<CommunityFeedPostV2 | null>(null);
  const [reportCategory, setReportCategory] = useState<
    "Harassment" | "Inappropriate content" | "Other"
  >("Inappropriate content");
  const [reportDetails, setReportDetails] = useState("");
  const [shareTargetPost, setShareTargetPost] =
    useState<CommunityFeedPostV2 | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  useEffect(() => {
    setStories(readFeedStoriesV2());
    setUserPosts(readUserPostsV2());
    setLikes(readFeedLikesV2());
    setBookmarks(readFeedBookmarksV2());
    setReplies(readFeedRepliesV2());
    setFollowedHandles(readFollowedHandlesV2());
    setBlockedIds(new Set(readBlockedUsersV2().map((b) => b.id)));

    const savedPhotos = readSavedProfilePhotos();
    setSelfPhotoUrl(savedPhotos[0] ?? undefined);
    const sessionUser = readDate2Storage<AuthUser | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    const resolvedName = sessionUser?.username || "You";
    setSelfName(resolvedName);
    setSelfHandle(`@${resolvedName.toLowerCase().replace(/\s+/g, "_")}`);

    const controller = new AbortController();
    chatService
      .getConversations(controller.signal)
      .then((res) => setConversations(res.conversations ?? []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const activeFriends = useMemo(() => {
    return conversations.filter((c) => !blockedIds.has(c.participant.id));
  }, [conversations, blockedIds]);

  const displayedFriends = useMemo(() => {
    if (!onlyActiveFriends) return activeFriends;
    return activeFriends.filter((_, idx) => idx % 2 === 0);
  }, [activeFriends, onlyActiveFriends]);

  const allPosts = useMemo<CommunityFeedPostV2[]>(() => {
    const mappedOwn: CommunityFeedPostV2[] = userPosts.map((p) => ({
      id: p.id,
      authorId: "current-user",
      handle: p.handle,
      displayName: p.author,
      subtitle: p.neighborhood ?? "Posted by you",
      avatarUrl: p.avatarUrl,
      caption: p.caption,
      hashtags: p.hashtags,
      mediaUrl: p.mediaUrl,
      createdAt: p.createdAt,
      isOwn: true,
      baseLikesCount: 1,
      baseCommentsCount: 0,
    }));
    return [...mappedOwn, ...DEFAULT_COMMUNITY_POSTS_V2];
  }, [userPosts]);

  const visiblePosts = useMemo(() => {
    if (activeTab === "following") {
      return allPosts.filter(
        (p) => p.isOwn || followedHandles.includes(p.handle)
      );
    }
    if (activeTab === "moments") {
      return allPosts.filter((p) => Boolean(p.mediaUrl));
    }
    return allPosts;
  }, [allPosts, activeTab, followedHandles]);

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = caption.trim();
    if (!trimmed && !postImageUrl) {
      setComposerError("Add text or a photo to post.");
      return;
    }
    setComposerError(null);
    const hashtags = Array.from(trimmed.matchAll(/#[a-z0-9_]+/gi)).map(
      (m) => m[0]
    );
    const cleanText = trimmed;
    try {
      const next = addUserPostV2({
        id: `user-post-${Date.now()}`,
        author: selfName,
        handle: selfHandle,
        avatarUrl: selfPhotoUrl,
        caption: cleanText,
        hashtags,
        mediaUrl: postImageUrl,
        createdAt: new Date().toISOString(),
      });
      setUserPosts(next);
      setCaption("");
      setPostImageUrl(undefined);
      showToast("Posted to community feed.");
    } catch {
      setComposerError("Storage limit reached; try a smaller image.");
    }
  };

  const handleAddStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyCaption.trim() && !storyMediaUrl) return;
    const next = addFeedStoryV2({
      authorId: "current-user",
      handle: selfHandle,
      displayName: selfName,
      avatarUrl: selfPhotoUrl,
      mediaUrl: storyMediaUrl,
      caption: storyCaption.trim() || "Sharing a moment",
      isOwn: true,
    });
    setStories(next);
    setStoryCaption("");
    setStoryMediaUrl(undefined);
    setStoryComposerOpen(false);
    showToast("Story added (expires in 24 hours).");
  };

  const handleToggleLike = (postId: string) => {
    const next = { ...likes, [postId]: !likes[postId] };
    setLikes(next);
    writeFeedLikesV2(next);
  };

  const handleToggleBookmark = (postId: string) => {
    const next = { ...bookmarks, [postId]: !bookmarks[postId] };
    setBookmarks(next);
    writeFeedBookmarksV2(next);
    showToast(next[postId] ? "Saved to bookmarks." : "Removed bookmark.");
  };

  const handleAddComment = (postId: string) => {
    const text = commentDraft.trim();
    if (!text) return;
    const existing = replies[postId] ?? [];
    const next = {
      ...replies,
      [postId]: [
        ...existing,
        { id: `c-${Date.now()}`, author: selfName, text },
      ],
    };
    setReplies(next);
    writeFeedRepliesV2(next);
    setCommentDraft("");
  };

  const handleSubmitReport = () => {
    if (!reportTargetPost) return;
    // TODO(backend): POST /v1/moderation/incident
    addSafetyReportV2({
      id: `rep-feed-${Date.now()}`,
      partnerName: `${reportTargetPost.displayName} (${reportTargetPost.handle})`,
      category: reportCategory,
      details: reportDetails.trim() || `Reported feed post ${reportTargetPost.id}`,
      createdAt: new Date().toISOString(),
    });
    setReportTargetPost(null);
    setReportDetails("");
    showToast("Report saved locally (Demo — no backend alerts sent).");
  };

  const handleShareToChat = (convId: string) => {
    if (!shareTargetPost) return;
    writePendingChatDraftV2({
      conversationId: convId,
      text: `Saw ${shareTargetPost.displayName}'s post: "${shareTargetPost.caption.slice(0, 80)}"`,
    });
    setShareTargetPost(null);
    router.push(`/chats?id=${encodeURIComponent(convId)}`);
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="feed"
        topBarTitle="Feed"
        eyebrow="COMMUNITY"
        title="Social feed"
        subtitle="Stories, active connections, and community moments."
        headerRightSlot={
          <Link
            href="/home"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
            <span>Discover</span>
          </Link>
        }
      >
        <div className="mx-auto max-w-4xl space-y-5">
          {statusNotice && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {statusNotice}
            </div>
          )}

          {/* Active Friends & Connections Rail */}
          <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--d2-lime)] ring-2 ring-[var(--d2-ink)]" />
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-ink)]">
                  Friends &amp; Active Connections ({activeFriends.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOnlyActiveFriends((v) => !v)}
                className="text-xs font-semibold text-[var(--d2-blue)] hover:underline"
              >
                {onlyActiveFriends ? "Show All" : "Recent Only"}
              </button>
            </div>

            {displayedFriends.length === 0 ? (
              <p className="text-xs text-[var(--d2-muted)]">
                Match with someone in Discovery to see active friends here.
              </p>
            ) : (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {displayedFriends.map((conv) => (
                  <Link
                    key={conv.id}
                    href={`/chats?id=${encodeURIComponent(conv.id)}`}
                    className="flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1.5 text-center transition-colors hover:bg-[var(--d2-muted-fill)]"
                  >
                    <ProfileAvatar
                      name={conv.participant.name}
                      photoUrl={conv.participant.photoUrl}
                      size="md"
                    />
                    <span className="max-w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                      {conv.participant.name}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* 24h Stories Rail */}
          <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                Stories · 24h Moments
              </h2>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--d2-blue)] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Story</span>
              </button>
            </div>

            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setStoryComposerOpen(true)}
                className="flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1 text-center hover:bg-[var(--d2-muted-fill)]"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[var(--d2-blue)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="max-w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                  Your Story
                </span>
              </button>

              {stories.map((story) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setViewingStory(story)}
                  className="flex w-20 shrink-0 flex-col items-center gap-1.5 rounded-[14px] p-1 text-center hover:bg-[var(--d2-muted-fill)]"
                >
                  <span className="relative flex h-14 w-14 items-center justify-center rounded-full p-0.5 ring-2 ring-[var(--d2-blue)]">
                    <ProfileAvatar
                      name={story.displayName}
                      photoUrl={story.avatarUrl}
                      size="md"
                    />
                    {story.isLive && (
                      <span className="absolute -bottom-1 rounded-full bg-[var(--d2-lime)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--d2-ink-on-lime)]">
                        LIVE
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate text-xs font-semibold text-[var(--d2-ink)]">
                    {story.displayName}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Create Post Composer */}
          <form
            onSubmit={handlePublishPost}
            className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 sm:p-5"
          >
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Share a moment, coffee spot, or hashtag (#date2)..."
              className="min-h-[72px] w-full resize-y rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3 text-sm text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:border-[var(--d2-ink)] focus:outline-none"
            />
            {postImageUrl && (
              <div className="relative overflow-hidden rounded-[14px] border border-[var(--d2-hairline)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={postImageUrl}
                  alt="Selected upload"
                  className="max-h-60 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPostImageUrl(undefined)}
                  aria-label="Remove image"
                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--d2-scrim)] text-[var(--d2-on-dark)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            {composerError && (
              <p className="text-xs font-semibold text-[var(--d2-danger)]">
                {composerError}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <input
                  ref={postFileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const url = await resizeImageToDataUrl(file);
                      setPostImageUrl(url);
                    } catch {
                      setComposerError("Could not process that photo.");
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => postFileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>Add Photo</span>
                </button>
              </div>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[10px] bg-[var(--d2-lime)] px-5 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Post</span>
              </button>
            </div>
          </form>

          {/* Feed Tabs */}
          <div className="flex items-center gap-2">
            {(
              [
                { id: "for_you", label: "For you" },
                { id: "following", label: "Following" },
                { id: "moments", label: "Moments" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] rounded-full px-4 text-xs font-bold transition-colors ${
                    active
                      ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                      : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Posts Stream */}
          {visiblePosts.length === 0 ? (
            <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <p className="text-sm font-bold text-[var(--d2-ink)]">
                No posts in this tab yet
              </p>
              <p className="mt-1 text-xs text-[var(--d2-muted)]">
                Follow people on the feed or switch back to For you.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visiblePosts.map((post) => {
                const isLiked = Boolean(likes[post.id]);
                const isBookmarked = Boolean(bookmarks[post.id]);
                const postReplies = replies[post.id] ?? [];
                const isFollowing = followedHandles.includes(post.handle);

                return (
                  <article
                    key={post.id}
                    className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          name={post.displayName}
                          photoUrl={post.avatarUrl}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-[var(--d2-ink)]">
                              {post.displayName}
                            </p>
                            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--d2-blue)]" />
                            <span className="truncate text-xs text-[var(--d2-muted)]">
                              {post.handle}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--d2-muted)]">
                            {post.subtitle} · {formatRelativeTime(post.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!post.isOwn ? (
                          <button
                            type="button"
                            onClick={() =>
                              setFollowedHandles(
                                toggleFollowedHandleV2(post.handle)
                              )
                            }
                            className={`min-h-[36px] rounded-full px-3 text-xs font-bold ${
                              isFollowing
                                ? "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                                : "bg-[var(--d2-ink)] text-[var(--d2-card)]"
                            }`}
                          >
                            {isFollowing ? "Following" : "Follow"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setUserPosts(deleteUserPostV2(post.id));
                              showToast("Post deleted.");
                            }}
                            aria-label="Delete own post"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--d2-hairline)] text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReportTargetPost(post)}
                          aria-label="Report post"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--d2-hairline)] text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)]"
                        >
                          <Flag className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {post.caption && (
                      <p className="text-sm leading-relaxed text-[var(--d2-ink)]">
                        {post.caption}
                      </p>
                    )}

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

                    {post.mediaUrl && (
                      <div className="overflow-hidden rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.mediaUrl}
                          alt={post.caption || post.displayName}
                          className="max-h-96 w-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--d2-hairline)] pt-3 text-xs font-semibold text-[var(--d2-muted)]">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(post.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] px-2.5 ${
                            isLiked
                              ? "bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
                              : "hover:bg-[var(--d2-muted-fill)]"
                          }`}
                        >
                          <Heart className="h-4 w-4" />
                          <span className="tabular-nums">
                            {post.baseLikesCount + (isLiked ? 1 : 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setOpenCommentsPostId((cur) =>
                              cur === post.id ? null : post.id
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] px-2.5 hover:bg-[var(--d2-muted-fill)]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span className="tabular-nums">
                            {post.baseCommentsCount + postReplies.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShareTargetPost(post)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] px-2.5 hover:bg-[var(--d2-muted-fill)]"
                        >
                          <Send className="h-4 w-4" />
                          <span>Share</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(post.id)}
                        aria-label="Save post"
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-[8px] px-2.5 ${
                          isBookmarked
                            ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                            : "hover:bg-[var(--d2-muted-fill)]"
                        }`}
                      >
                        <Bookmark className="h-4 w-4" />
                        <span>{isBookmarked ? "Saved" : "Save"}</span>
                      </button>
                    </div>

                    {openCommentsPostId === post.id && (
                      <div className="space-y-2.5 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3.5">
                        {postReplies.length === 0 ? (
                          <p className="text-xs text-[var(--d2-muted)]">
                            No comments yet. Say hello!
                          </p>
                        ) : (
                          <ul className="space-y-1.5 text-xs">
                            {postReplies.map((r) => (
                              <li key={r.id}>
                                <span className="font-bold text-[var(--d2-ink)]">
                                  {r.author}:{" "}
                                </span>
                                <span className="text-[var(--d2-ink)]">
                                  {r.text}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder="Write a comment..."
                            className="min-h-[40px] flex-1 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs text-[var(--d2-ink)] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment(post.id)}
                            className="min-h-[40px] rounded-[10px] bg-[var(--d2-lime)] px-3.5 text-xs font-bold text-[var(--d2-ink-on-lime)]"
                          >
                            Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Add Story Dialog */}
        {storyComposerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create 24h story"
            onClick={() => setStoryComposerOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <form
              onSubmit={handleAddStory}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-[var(--d2-ink)] shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Share a 24h Story</h3>
                <button
                  type="button"
                  onClick={() => setStoryComposerOpen(false)}
                  aria-label="Close"
                  className="h-9 w-9 rounded-full hover:bg-[var(--d2-muted-fill)]"
                >
                  <X className="mx-auto h-4 w-4" />
                </button>
              </div>
              <input
                type="text"
                value={storyCaption}
                onChange={(e) => setStoryCaption(e.target.value)}
                placeholder="What are you up to right now?"
                className="min-h-[44px] w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-sm"
              />
              <input
                ref={storyFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    setStoryMediaUrl(await resizeImageToDataUrl(file));
                  } catch {
                    showToast("Could not process story photo.");
                  }
                }}
              />
              <button
                type="button"
                onClick={() => storyFileRef.current?.click()}
                className="min-h-[42px] w-full rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-xs font-semibold"
              >
                {storyMediaUrl ? "Photo attached (Replace)" : "Attach Story Photo (Optional)"}
              </button>
              <button
                type="submit"
                className="min-h-[46px] w-full rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
              >
                Publish 24h Story
              </button>
            </form>
          </div>
        )}

        {/* Story Viewer Modal */}
        {viewingStory && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${viewingStory.displayName} story`}
            onClick={() => setViewingStory(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ProfileAvatar
                    name={viewingStory.displayName}
                    photoUrl={viewingStory.avatarUrl}
                    size="sm"
                  />
                  <div>
                    <p className="text-sm font-bold">
                      {viewingStory.displayName}
                    </p>
                    <p className="text-xs text-[var(--d2-muted)]">
                      {viewingStory.handle} ·{" "}
                      {formatRelativeTime(viewingStory.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {viewingStory.isOwn && (
                    <button
                      type="button"
                      onClick={() => {
                        setStories(deleteFeedStoryV2(viewingStory.id));
                        setViewingStory(null);
                        showToast("Story removed.");
                      }}
                      className="rounded-[8px] px-2.5 py-1 text-xs font-bold text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]"
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingStory(null)}
                    aria-label="Close story"
                    className="h-9 w-9 rounded-full hover:bg-[var(--d2-muted-fill)]"
                  >
                    <X className="mx-auto h-4 w-4" />
                  </button>
                </div>
              </div>
              {viewingStory.mediaUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={viewingStory.mediaUrl}
                  alt={viewingStory.caption}
                  className="max-h-80 w-full rounded-[14px] object-cover"
                />
              )}
              <p className="text-sm text-[var(--d2-ink)]">
                {viewingStory.caption}
              </p>
            </div>
          </div>
        )}

        {/* Share to Chat Modal */}
        {shareTargetPost && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share post to chat"
            onClick={() => setShareTargetPost(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm space-y-3 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">Share to a match chat</h3>
                <button
                  type="button"
                  onClick={() => setShareTargetPost(null)}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {activeFriends.length === 0 ? (
                <p className="text-xs text-[var(--d2-muted)]">
                  No active match conversations yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {activeFriends.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleShareToChat(c.id)}
                      className="flex min-h-[44px] w-full items-center justify-between rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3.5 text-xs font-semibold hover:bg-[var(--d2-pale-lime)]"
                    >
                      <span>{c.participant.name}</span>
                      <Send className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Report Post Modal */}
        {reportTargetPost && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Report post"
            onClick={() => setReportTargetPost(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-xl"
            >
              <h3 className="text-base font-bold">
                Report {reportTargetPost.displayName}&apos;s post
              </h3>
              <select
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(
                    e.target.value as
                      | "Harassment"
                      | "Inappropriate content"
                      | "Other"
                  )
                }
                className="min-h-[44px] w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs font-semibold"
              >
                <option value="Harassment">Harassment</option>
                <option value="Inappropriate content">
                  Inappropriate content
                </option>
                <option value="Other">Other</option>
              </select>
              <textarea
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Additional details (optional)"
                className="w-full rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setReportTargetPost(null)}
                  className="min-h-[44px] flex-1 rounded-[10px] border border-[var(--d2-hairline)] text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSubmitReport}
                  className="min-h-[44px] flex-1 rounded-[10px] bg-[var(--d2-danger)] text-xs font-bold text-[var(--d2-on-dark)]"
                >
                  Submit Report
                </button>
              </div>
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
