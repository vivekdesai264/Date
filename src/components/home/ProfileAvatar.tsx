"use client";

import React, { useEffect, useState } from "react";
import { User } from "lucide-react";

interface ProfileAvatarProps {
  name: string;
  photoUrl?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps["size"]>, string> = {
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-base",
  lg: "h-16 w-16 text-xl",
};

function isUsableAvatarSrc(src?: string): src is string {
  if (!src || typeof src !== "string") return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return false;
  if (trimmed.startsWith("blob:")) return false;
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/")
  );
}

export function ProfileAvatar({
  name,
  photoUrl,
  size = "md",
  className = "",
}: ProfileAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const trimmedName = name?.trim() ?? "";
  const initial = trimmedName ? trimmedName[0].toUpperCase() : "";
  const showImage = isUsableAvatarSrc(photoUrl) && !imgFailed;

  if (showImage) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={photoUrl}
        alt={trimmedName || "Profile photo"}
        onError={() => setImgFailed(true)}
        onLoad={(e) => {
          if (
            e.currentTarget.naturalWidth < 16 ||
            e.currentTarget.naturalHeight < 16
          ) {
            setImgFailed(true);
          }
        }}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))] object-cover ${className}`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))] font-sans font-bold text-[var(--d2-ink,var(--ink))] ${className}`}
    >
      {initial || <User className="h-4 w-4" />}
    </span>
  );
}
