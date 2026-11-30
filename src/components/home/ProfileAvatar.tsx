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
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-[#B8DDF0] bg-[#E8F4F8] object-cover dark:border-[#2A304A] dark:bg-[#22283F]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-[#B8DDF0] bg-[#E8F4F8] font-sans font-bold text-[#1C2134] dark:border-[#2A304A] dark:bg-[#22283F] dark:text-[#7DE8E8]`}
    >
      {initial || <User className="h-4 w-4" />}
    </span>
  );
}
