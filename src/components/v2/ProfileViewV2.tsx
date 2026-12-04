"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  CheckCircle2,
  Eye,
  Heart,
  ImagePlus,
  LayoutGrid,
  List,
  MapPin,
  MessageCircle,
  PencilLine,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { InterestSelectionSection } from "@/components/onboarding/InterestSelectionSection";
import { ProfilePhotoManager } from "@/components/onboarding/ProfilePhotoManager";
import {
  PostComposerModal,
  formatPostTimestamp,
} from "@/components/social/PostComposerModal";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  DEFAULT_VISIBILITY_SETTINGS,
  DISCOVERY_PREFERENCE_OPTIONS,
  PROFILE_VISIBILITY_OPTIONS,
  SEX_OPTIONS,
  type DiscoveryPreferenceId,
  type ProfileVisibilitySettings,
  type SexOptionId,
} from "@/lib/profile/personalInfoConfig";
import {
  readSavedProfilePhotos,
  writeSavedProfilePhotos,
} from "@/lib/profile/photoStorage";
import { readDate2Storage, writeDate2Storage } from "@/lib/storage/date2Storage";
import {
  deleteUserPostV2,
  readFeedBookmarksV2,
  readFeedLikesV2,
  readFeedRepliesV2,
  readProfilePromptV2,
  readUserPostsV2,
  subscribeUserPostsV2,
  type DateIntentionOption,
  type ProfilePromptV2,
  type UserUploadedPostV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import {
  profileService,
  type InterestCategory,
} from "@/services/profile/profileService";

interface LocalProfileExtras {
  displayName: string;
  bio: string;
  dob: string;
  pronouns: string;
  orientation: string;
  connectionIntent: DateIntentionOption;
}

const DEFAULT_EXTRAS: LocalProfileExtras = {
  displayName: "",
  bio: "",
  dob: "2000-05-15",
  pronouns: "They/Them",
  orientation: "Queer",
  connectionIntent: "Open to both",
};

function ProfileContent({ user }: { user?: AuthUser }) {
  const storageKey = `date2_v1_spectrum_${user?.id ?? "guest"}`;

  const [photos, setPhotos] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [dob, setDob] = useState("2000-05-15");
  const [pronouns, setPronouns] = useState("They/Them");
  const [orientation, setOrientation] = useState("Queer");
  const [connectionIntent, setConnectionIntent] =
    useState<DateIntentionOption>("Open to both");

  const [sex, setSex] = useState<SexOptionId | null>("FEMALE");
  const [interestedIn, setInterestedIn] = useState<DiscoveryPreferenceId[]>([
    "MEN",
    "WOMEN",
  ]);
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(
    DEFAULT_VISIBILITY_SETTINGS
  );
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);

  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [loadingInterests, setLoadingInterests] = useState(true);
  const [interestsLoadError, setInterestsLoadError] = useState<string | null>(
    null
  );

  const [prompt, setPrompt] = useState<ProfilePromptV2 | null>(null);
  const [userPosts, setUserPosts] = useState<UserUploadedPostV2[]>([]);
  const [postsViewMode, setPostsViewMode] = useState<"grid" | "list">("grid");
  const [postComposerOpen, setPostComposerOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<UserUploadedPostV2 | null>(
    null
  );
  const [postLikes, setPostLikes] = useState<Record<string, boolean>>({});
  const [postBookmarks, setPostBookmarks] = useState<Record<string, boolean>>(
    {}
  );
  const [postReplies, setPostReplies] = useState<
    Record<string, { id: string; author: string; text: string }[]>
  >({});
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadInterests = useCallback(async (signal?: AbortSignal) => {
    setLoadingInterests(true);
    setInterestsLoadError(null);
    try {
      const res = await profileService.getInterests(signal);
      setCategories(res.categories);
    } catch {
      setInterestsLoadError("Unable to load interest categories right now.");
    } finally {
      setLoadingInterests(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadInterests(controller.signal);

    setPhotos(readSavedProfilePhotos());
    setPrompt(readProfilePromptV2());

    const syncPostsAndMeta = () => {
      setUserPosts(readUserPostsV2());
      setPostLikes(readFeedLikesV2());
      setPostBookmarks(readFeedBookmarksV2());
      setPostReplies(readFeedRepliesV2());
    };
    syncPostsAndMeta();
    const unsubPosts = subscribeUserPostsV2(syncPostsAndMeta);

    const extras = readDate2Storage<Partial<LocalProfileExtras> | null>(
      storageKey,
      null
    );
    setDisplayName(
      extras?.displayName || user?.username || DEFAULT_EXTRAS.displayName
    );
    setBio(extras?.bio ?? DEFAULT_EXTRAS.bio);
    setDob(extras?.dob ?? DEFAULT_EXTRAS.dob);
    setPronouns(extras?.pronouns ?? DEFAULT_EXTRAS.pronouns);
    setOrientation(extras?.orientation ?? DEFAULT_EXTRAS.orientation);
    setConnectionIntent(
      extras?.connectionIntent ?? DEFAULT_EXTRAS.connectionIntent
    );

    profileService
      .getPersonalInfo(controller.signal)
      .then((res) => {
        if (!res?.personalInfo) return;
        if (res.personalInfo.sex) setSex(res.personalInfo.sex);
        if (res.personalInfo.interestedIn?.length) {
          setInterestedIn(res.personalInfo.interestedIn);
        }
        if (res.personalInfo.visibility) {
          setVisibility(res.personalInfo.visibility);
        }
        if (res.personalInfo.interests?.length) {
          setSelectedInterestIds(res.personalInfo.interests);
        }
        if (res.personalInfo.photos?.length) {
          setPhotos(res.personalInfo.photos);
          writeSavedProfilePhotos(res.personalInfo.photos);
        }
      })
      .catch(() => {
        // Ignore abort
      });

    return () => {
      controller.abort();
      unsubPosts();
    };
  }, [loadInterests, storageKey, user?.username]);

  const toggleInterestedIn = (optionId: DiscoveryPreferenceId) => {
    setInterestedIn((prev) =>
      prev.includes(optionId)
        ? prev.filter((item) => item !== optionId)
        : [...prev, optionId]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);

    if (!sex) {
      setSaveError("Please select how you identify.");
      return;
    }
    if (interestedIn.length === 0) {
      setSaveError("Please select at least one option under Interested In.");
      return;
    }

    setSaving(true);
    try {
      writeSavedProfilePhotos(photos);
      writeDate2Storage(storageKey, {
        firstName: displayName.trim() || user?.username || "Date² Member",
        displayName: displayName.trim() || user?.username || "Date² Member",
        bio: bio.trim(),
        shortBio: bio.trim(),
        dob,
        pronouns,
        orientation,
        connectionIntent,
      });

      await profileService.savePersonalInfo({
        sex,
        interestedIn,
        visibility,
        interests: selectedInterestIds,
        photos,
      });

      setSaveMessage("Profile saved locally.");
    } catch {
      setSaveError("Could not save profile changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUserPost = (postId: string) => {
    const next = deleteUserPostV2(postId);
    setUserPosts(next);
    if (selectedPost?.id === postId) {
      setSelectedPost(null);
    }
  };

  const headingName = displayName.trim() || user?.username || "Your Profile";
  const authorHandle = user?.username
    ? `@${user.username.toLowerCase()}`
    : "@you";

  return (
    <AppShellV2
      activeNav="profile"
      eyebrow="PROFILE"
      title={headingName}
      subtitle="View and edit your photos, bio, personal info, and interests."
      backHref="/home"
    >
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Profile Hero Card (Lime fill with Ink text) */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--lime)] p-5">
          <div className="flex min-w-0 items-center gap-4">
            {photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photos[0]}
                alt={headingName}
                className="h-16 w-16 shrink-0 rounded-full border-2 border-[var(--white)] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[var(--white)] bg-[var(--white)] text-xl font-semibold text-[var(--ink)]">
                {headingName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--white)]">
                  THIS IS YOU
                </span>
                <h2 className="truncate text-lg font-semibold text-[var(--ink)]">
                  {headingName}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--white)] px-2.5 py-0.5 text-xs font-semibold text-[var(--ink)]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--blue)]" />
                  <span>Verified</span>
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--ink)]">
                {pronouns} · {orientation} · {connectionIntent}
              </p>
            </div>
          </div>

          <button
            type="submit"
            form="profile-edit-form"
            disabled={saving}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-[12px] bg-[var(--white)] px-5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--sage)] disabled:opacity-50"
          >
            <Save className="h-4 w-4 text-[var(--ink)]" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>

        {saveMessage && (
          <div className="rounded-[16px] border border-[var(--blue)] bg-[var(--sage)] px-4 py-3 text-xs font-semibold text-[var(--ink)]">
            {saveMessage}
          </div>
        )}
        {saveError && (
          <div
            role="alert"
            className="rounded-[16px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-4 py-3 text-xs font-semibold text-[var(--danger)]"
          >
            {saveError}
          </div>
        )}

        {/* Uploaded Posts Gallery / List */}
        <section
          aria-labelledby="profile-posts-heading"
          className="space-y-4 rounded-[24px] border border-[var(--line)] bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3
                id="profile-posts-heading"
                className="text-base font-semibold text-[var(--ink)]"
              >
                Posts ({userPosts.length})
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Your uploaded photos, captions, and hashtags from Home.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <div
                role="group"
                aria-label="Posts view layout"
                className="inline-flex rounded-[10px] border border-[var(--line)] bg-[var(--sage)] p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setPostsViewMode("grid")}
                  aria-label="Grid view"
                  aria-pressed={postsViewMode === "grid"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] transition-colors ${
                    postsViewMode === "grid"
                      ? "bg-white text-[var(--ink)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPostsViewMode("list")}
                  aria-label="List view"
                  aria-pressed={postsViewMode === "list"}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] transition-colors ${
                    postsViewMode === "list"
                      ? "bg-white text-[var(--ink)] shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--ink)]"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPostComposerOpen(true)}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[10px] bg-[var(--lime)] px-3.5 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Upload Post</span>
              </button>
            </div>
          </div>

          {userPosts.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--line)] bg-[var(--sage)]/60 px-5 py-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--ink)]">
                <ImagePlus className="h-5 w-5 text-[var(--blue)]" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--ink)]">
                No uploaded posts yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--muted)]">
                Posts you create on Home or from your profile appear here with
                their photo, caption, hashtags, and timestamp.
              </p>
              <button
                type="button"
                onClick={() => setPostComposerOpen(true)}
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[var(--ink)] px-4 text-xs font-semibold text-white hover:bg-[var(--ink-hover)]"
              >
                <ImagePlus className="h-4 w-4 text-[var(--lime)]" />
                <span>Create your first post</span>
              </button>
            </div>
          ) : postsViewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {userPosts.map((post) => {
                const liked = !!postLikes[post.id];
                const bookmarked = !!postBookmarks[post.id];
                const replyCount = (postReplies[post.id] ?? []).length;
                return (
                  <article
                    key={post.id}
                    className="flex flex-col justify-between overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--white)]"
                  >
                    {post.mediaUrl ? (
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="group relative block w-full overflow-hidden bg-[var(--sage)] text-left"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.mediaUrl}
                          alt={post.caption}
                          className="h-36 w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="flex h-24 w-full items-center justify-center bg-[var(--lime-soft)] px-3 text-center text-xs font-semibold text-[var(--ink)]"
                      >
                        <span className="line-clamp-3">{post.caption}</span>
                      </button>
                    )}

                    <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                      <div className="space-y-1">
                        <p className="line-clamp-2 text-xs font-medium text-[var(--ink)]">
                          {post.caption}
                        </p>
                        {post.hashtags.length > 0 && (
                          <p className="truncate text-[11px] font-semibold text-[var(--blue)]">
                            {post.hashtags.join(" ")}
                          </p>
                        )}
                        <p className="text-[10px] text-[var(--muted)]">
                          {formatPostTimestamp(post.createdAt)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1 border-t border-[var(--sage)] pt-2">
                        <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span className="inline-flex items-center gap-0.5">
                            <Heart
                              className={`h-3 w-3 ${
                                liked
                                  ? "fill-[var(--magenta)] text-[var(--magenta)]"
                                  : ""
                              }`}
                            />
                            {liked ? 1 : 0}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <MessageCircle className="h-3 w-3" />
                            {replyCount}
                          </span>
                          {bookmarked && (
                            <Bookmark className="h-3 w-3 fill-[var(--ink)] text-[var(--ink)]" />
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedPost(post)}
                            aria-label={`View post ${post.caption}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUserPost(post.id)}
                            aria-label={`Delete post ${post.caption}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[var(--sage)] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {userPosts.map((post) => {
                const liked = !!postLikes[post.id];
                const bookmarked = !!postBookmarks[post.id];
                const replyCount = (postReplies[post.id] ?? []).length;
                return (
                  <article
                    key={post.id}
                    className="flex flex-col gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 gap-3">
                      {post.mediaUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={post.mediaUrl}
                          alt={post.caption}
                          className="h-20 w-20 shrink-0 rounded-[12px] object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-medium text-[var(--ink)]">
                          {post.caption}
                        </p>
                        {post.hashtags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {post.hashtags.map((tag) => (
                              <span
                                key={tag}
                                className="text-xs font-semibold text-[var(--blue)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--muted)]">
                          <span>{formatPostTimestamp(post.createdAt)}</span>
                          {post.neighborhood && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-[var(--blue)]" />
                              {post.neighborhood}
                            </span>
                          )}
                          <span>{liked ? "1 like" : "0 likes"}</span>
                          <span>{replyCount} replies</span>
                          {bookmarked && <span>Saved</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPost(post)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-[var(--sage)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUserPost(post.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--line)] bg-white px-3 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <form
          id="profile-edit-form"
          onSubmit={(e) => void handleSaveProfile(e)}
          className="space-y-5"
        >

        {/* Photos */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              Profile Photos
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Upload, reorder, crop, or remove photos shown on your profile.
            </p>
          </div>
          <ProfilePhotoManager
            photos={photos}
            onChange={(next) => {
              setPhotos(next);
              writeSavedProfilePhotos(next);
            }}
          />
        </section>

        {/* Name, Bio & Personal Info */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5 space-y-4">
          <h3 className="text-base font-semibold text-[var(--ink)]">
            Name, Bio &amp; Personal Info
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="date2-input-base"
              />
            </div>

            <div>
              <label
                htmlFor="profile-dob"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Date of Birth
              </label>
              <input
                id="profile-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="date2-input-base"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="mb-1 block text-xs font-semibold text-[var(--ink)]"
            >
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a short bio about what you enjoy..."
              className="date2-input-base min-h-[88px] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="profile-pronouns"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Pronouns
              </label>
              <select
                id="profile-pronouns"
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                className="date2-input-base"
              >
                <option value="She/Her">She/Her</option>
                <option value="He/Him">He/Him</option>
                <option value="They/Them">They/Them</option>
                <option value="Ask me">Ask me</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-orientation"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Orientation
              </label>
              <select
                id="profile-orientation"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="date2-input-base"
              >
                <option value="Straight">Straight</option>
                <option value="Gay">Gay</option>
                <option value="Lesbian">Lesbian</option>
                <option value="Bisexual">Bisexual</option>
                <option value="Pansexual">Pansexual</option>
                <option value="Queer">Queer</option>
                <option value="Asexual">Asexual</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-intent"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Looking For
              </label>
              <select
                id="profile-intent"
                value={connectionIntent}
                onChange={(e) =>
                  setConnectionIntent(e.target.value as DateIntentionOption)
                }
                className="date2-input-base"
              >
                <option value="Long-term">Long-term</option>
                <option value="Short-term">Short-term</option>
                <option value="Open to both">Open to both</option>
              </select>
            </div>
          </div>
        </section>

        {/* Sex Selector (strictly Male, Female, Trans, Others) */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">Sex</h3>
            <p className="text-xs text-[var(--muted)]">
              Select one option for your profile.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Sex"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {SEX_OPTIONS.map((opt) => {
              const selected = sex === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSex(opt.id)}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border px-3 text-sm font-semibold transition-colors ${
                    selected
                      ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                      : "border-[var(--line)] bg-[var(--white)] text-[var(--muted)] hover:bg-[var(--sage)]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && <Check className="h-4 w-4 text-[var(--blue)]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Interested In Checkboxes */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[var(--ink)]">
              Interested In
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Choose one or more groups you’d like to connect with.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
              const checked = interestedIn.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    checked
                      ? "border-[var(--ink)] bg-[var(--sage)] text-[var(--ink)]"
                      : "border-[var(--line)] bg-white text-[var(--muted)] hover:bg-[var(--white)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleInterestedIn(opt.id)}
                    className="h-4 w-4 accent-[var(--ink)]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] font-normal text-[var(--muted)]">
                      {opt.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* Profile Visibility */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-[var(--ink)]">
            Profile Visibility
          </h3>
          <div className="space-y-2.5">
            {PROFILE_VISIBILITY_OPTIONS.map((opt) => {
              const enabled = visibility[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    setVisibility((prev) => ({
                      ...prev,
                      [opt.key]: !prev[opt.key],
                    }))
                  }
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--white)] px-4 py-3 text-left hover:bg-[var(--sage)]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {opt.label}
                    </p>
                    <p className="text-xs text-[var(--muted)]">{opt.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-[8px] px-3 py-1 text-xs font-semibold ${
                      enabled
                        ? "bg-[var(--blue-soft)] text-[var(--ink)]"
                        : "bg-white text-[var(--muted)] border border-[var(--line)]"
                    }`}
                  >
                    {enabled ? "On" : "Off"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Profile Prompt Preview */}
        {prompt && (
          <section className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                  {prompt.question.toUpperCase()} ·{" "}
                  {prompt.showOnProfile ? "VISIBLE" : "HIDDEN"}
                </p>
                <p className="mt-1.5 text-base font-semibold leading-relaxed text-[var(--ink)]">
                  “{prompt.answer}”
                </p>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[var(--blue)]" />
            </div>
            <div className="mt-3">
              <Link
                href="/profile/prompts"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] border border-[var(--ink)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
              >
                <PencilLine className="h-4 w-4" />
                <span>Edit profile prompt</span>
              </Link>
            </div>
          </section>
        )}

        {/* Searchable, Categorized, Reorderable Interest Tags */}
        <section className="rounded-[24px] border border-[var(--line)] bg-white p-5">
          <InterestSelectionSection
            categories={categories}
            loading={loadingInterests}
            loadError={interestsLoadError}
            onRetryLoad={() => void loadInterests()}
            selectedInterestIds={selectedInterestIds}
            onChangeSelected={setSelectedInterestIds}
          />
        </section>

        <button
          type="submit"
          disabled={saving}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving changes..." : "Save Profile Changes"}</span>
        </button>
        </form>
      </div>

      {/* Upload Post Modal */}
      <PostComposerModal
        open={postComposerOpen}
        authorName={headingName}
        authorHandle={authorHandle}
        onClose={() => setPostComposerOpen(false)}
        onCreated={(next) => setUserPosts(next)}
      />

      {/* View Uploaded Post Modal */}
      {selectedPost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="View uploaded post"
          onClick={() => setSelectedPost(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[var(--line)] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[var(--ink)]">
                  {selectedPost.author}
                </p>
                <p className="text-xs text-[var(--muted)]">
                  {formatPostTimestamp(selectedPost.createdAt)}
                  {selectedPost.neighborhood ? ` · ${selectedPost.neighborhood}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Close post view"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedPost.mediaUrl && (
              <div className="mt-4 overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--sage)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedPost.mediaUrl}
                  alt={selectedPost.caption}
                  className="max-h-80 w-full object-cover"
                />
              </div>
            )}

            <p className="mt-4 text-sm leading-relaxed text-[var(--ink)]">
              {selectedPost.caption}
            </p>

            {selectedPost.hashtags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selectedPost.hashtags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-xs font-semibold text-[var(--blue)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-4">
              <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
                <span>{postLikes[selectedPost.id] ? "1 like" : "0 likes"}</span>
                <span>{(postReplies[selectedPost.id] ?? []).length} replies</span>
                {postBookmarks[selectedPost.id] && <span>Bookmarked</span>}
              </div>
              <button
                type="button"
                onClick={() => handleDeleteUserPost(selectedPost.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] bg-[var(--danger)] px-4 text-xs font-semibold text-white hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete Post</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShellV2>
  );
}

export function ProfileViewV2() {
  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => <ProfileContent user={user} />}
    </OnboardingGuard>
  );
}
