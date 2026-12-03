"use client";

import React from "react";
import { User } from "lucide-react";

interface ProfileAvatarProps {
  name: string;
  photoUrl?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps["size"]>, string> = {
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-base",
  lg: "h-16 w-16 text-xl",
};

export function ProfileAvatar({
  name,
  photoUrl,
  size = "md",
}: ProfileAvatarProps) {
  const trimmedName = name?.trim() ?? "";
  const initial = trimmedName ? trimmedName[0].toUpperCase() : "";

  if (photoUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photoUrl}
        alt={trimmedName || "Profile photo"}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-[var(--line)] bg-[var(--sage)] object-cover dark:border-[var(--ink-hover)] dark:bg-[var(--ink-hover)]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--sage)] font-sans font-bold text-[var(--ink)] dark:border-[var(--ink-hover)] dark:bg-[var(--ink-hover)] dark:text-[var(--lime)]`}
    >
      {initial || <User className="h-4 w-4" />}
    </span>
  );
}
