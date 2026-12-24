"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { ProfileAvatar } from "@/components/home/ProfileAvatar";
import { runAllLogoutCleanups } from "@/lib/auth/sessionCleanup";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import {
  DATE2_STORAGE_KEYS,
  clearAllDate2Storage,
} from "@/lib/storage/date2Storage";
import {
  AuthServiceError,
  authService,
} from "@/services/auth/authService";

export function HelpSafetyDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-dialog-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-3xl border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-card"
      >
        <div>
          <h2
            id="help-dialog-title"
            className="text-lg font-bold text-[var(--d2-ink,var(--ink))]"
          >
            Help &amp; Date² Safety
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--d2-muted,var(--muted))]">
            Need support or want to report an urgent safety concern? Use
            in-chat Block &amp; Mute tools anytime, or reach our 24/7 Trust
            &amp; Safety desk at{" "}
            <span className="font-semibold text-[var(--d2-ink,var(--ink))]">
              safety@date2.app
            </span>
            .
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] w-full rounded-[12px] bg-[var(--d2-lime,var(--lime))] px-4 py-2.5 text-sm font-semibold text-[var(--d2-ink-on-lime,var(--ink))] hover:bg-[var(--d2-lime-hover,var(--lime-hover))]"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

interface ProfileAccountMenuProps {
  username?: string;
  displayName?: string;
  age?: number | null;
  sublabel?: string;
  showHomeLink?: boolean;
  theme?: "brand" | "date2";
  variant?: "pill" | "rail-card";
  isDark?: boolean;
  menuPlacement?: "bottom-right" | "top-left";
  onThemeChange?: (isDark: boolean) => void;
}

export function ProfileAccountMenu({
  username,
  displayName,
  age,
  sublabel,
  theme = "brand",
  variant = "pill",
  isDark = false,
  menuPlacement = "bottom-right",
  onThemeChange,
}: ProfileAccountMenuProps) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [mainPhotoUrl, setMainPhotoUrl] = useState<string | undefined>(
    undefined
  );
  const [darkMode, setDarkMode] = useState(isDark);

  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = readSavedProfilePhotos();
    setMainPhotoUrl(saved[0] ?? undefined);
    if (typeof document !== "undefined") {
      setDarkMode(document.documentElement.classList.contains("dark"));
    }
  }, [menuOpen, username]);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  const handleToggleDarkMode = () => {
    if (typeof document === "undefined") return;
    const nextDark = !darkMode;
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      window.localStorage.setItem(
        DATE2_STORAGE_KEYS.theme,
        nextDark ? "dark" : "light"
      );
    } catch {
      // Ignore storage failures
    }
    setDarkMode(nextDark);
    onThemeChange?.(nextDark);
  };

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      await authService.logout();
      runAllLogoutCleanups();
      setConfirmOpen(false);
      setMenuOpen(false);
      router.replace("/login");
    } catch (err) {
      setLogoutError(
        err instanceof AuthServiceError
          ? err.message
          : "Unable to complete logout right now. Please try again."
      );
      setIsLoggingOut(false);
    }
  };

  const primaryName = displayName?.trim() || username?.trim() || "Account";
  const nameWithAge =
    typeof age === "number" && age >= 18 && age <= 120
      ? `${primaryName}, ${age}`
      : primaryName;
  const secondaryText =
    sublabel?.trim() || (username?.trim() ? `@${username.trim()}` : "Member");

  return (
    <>
      <div ref={menuRef} className="relative">
        {variant === "rail-card" ? (
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`${nameWithAge} account menu`}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex min-h-[48px] w-full items-center justify-start overflow-hidden rounded-[12px] px-2 py-1.5 text-left transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
          >
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center">
              <ProfileAvatar
                name={primaryName}
                photoUrl={mainPhotoUrl}
                size="sm"
                className="shrink-0"
              />
            </span>
            <span className="d2-rail-label flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden">
              <span className="min-w-0 flex-1 pl-3">
                <span className="block truncate text-xs font-bold text-[var(--d2-ink,var(--ink))]">
                  {nameWithAge}
                </span>
                <span className="block truncate text-[11px] text-[var(--d2-muted,var(--muted))]">
                  {secondaryText}
                </span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className={`h-4 w-4 shrink-0 text-[var(--d2-muted,var(--muted))] transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              >
                <path
                  fillRule="evenodd"
                  d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
          </button>
        ) : (
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className={`${
              menuPlacement === "top-left"
                ? "w-full justify-center lg:justify-between "
                : ""
            }${
              isDark
                ? "inline-flex items-center gap-2 rounded-full border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--ink))] py-1 pl-1 pr-1 lg:pr-3 text-xs font-bold text-[var(--d2-ink,var(--white))] transition-colors hover:bg-[var(--d2-muted-fill,var(--ink-hover))]"
                : theme === "date2"
                  ? "inline-flex items-center gap-2 rounded-full border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] py-1 pl-1 pr-2 min-[400px]:pr-3 text-xs font-bold text-[var(--d2-ink,var(--ink))] shadow-sm transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
                  : "inline-flex items-center gap-2 rounded-full border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] py-1 pl-1 pr-3 text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
            }`}
          >
            <ProfileAvatar
              name={primaryName}
              photoUrl={mainPhotoUrl}
              size="sm"
            />
            <span
              className={
                menuPlacement === "top-left"
                  ? "hidden max-w-[120px] truncate lg:inline"
                  : "hidden max-w-[140px] truncate min-[400px]:inline"
              }
            >
              {primaryName}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`h-4 w-4 text-[var(--d2-muted,var(--muted))] transition-transform ${
                menuPlacement === "top-left"
                  ? "hidden lg:block "
                  : "hidden min-[400px]:block "
              }${menuOpen ? "rotate-180" : ""}`}
            >
              <path
                fillRule="evenodd"
                d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}

        {menuOpen && (
          <div
            role="menu"
            aria-label="Account menu"
            className={`absolute z-50 rounded-[16px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-1.5 text-[var(--d2-ink,var(--ink))] shadow-card ${
              menuPlacement === "top-left"
                ? "bottom-full left-0 mb-2 w-[216px]"
                : "right-0 mt-2 w-56 max-w-[calc(100vw-2rem)]"
            }`}
          >
            <div className="border-b border-[var(--d2-hairline,var(--line))] px-3 py-2">
              <p className="text-[11px] text-[var(--d2-muted,var(--muted))]">
                Signed in as
              </p>
              <p className="truncate text-xs font-bold text-[var(--d2-ink,var(--ink))]">
                {nameWithAge}
              </p>
              {secondaryText && (
                <p className="truncate text-[11px] text-[var(--d2-muted,var(--muted))]">
                  {secondaryText}
                </p>
              )}
            </div>

            <div className="py-1">
              <Link
                href="/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                Profile
              </Link>
              <Link
                href="/privacy"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                Privacy Settings
              </Link>
              <Link
                href="/profile/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                Account Settings
              </Link>
              <Link
                href="/security-check/status"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                Verification Status
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleToggleDarkMode}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                <span>{darkMode ? "Light mode" : "Dark mode"}</span>
                {darkMode ? (
                  <Sun className="h-3.5 w-3.5 text-[var(--d2-muted,var(--muted))]" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[var(--d2-muted,var(--muted))]" />
                )}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setHelpOpen(true);
                }}
                className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))]"
              >
                Help &amp; Safety
              </button>
              {process.env.NODE_ENV !== "production" && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    runAllLogoutCleanups();
                    clearAllDate2Storage();
                    window.location.href = "/register";
                  }}
                  className="block w-full rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--d2-muted,var(--muted))] transition-colors hover:bg-[var(--d2-muted-fill,var(--sage))] hover:text-[var(--d2-ink,var(--ink))]"
                >
                  Reset Demo Data
                </button>
              )}
            </div>

            <div className="border-t border-[var(--d2-hairline,var(--line))] pt-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  setLogoutError(null);
                  setConfirmOpen(true);
                }}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold text-[var(--d2-danger,var(--danger))] transition-colors hover:bg-[var(--d2-danger-soft,var(--danger-soft))]"
              >
                <span>Logout</span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 4.25A2.25 2.25 0 0 1 5.25 2h5.5A2.25 2.25 0 0 1 13 4.25v2a.75.75 0 0 1-1.5 0v-2a.75.75 0 0 0-.75-.75h-5.5a.75.75 0 0 0-.75.75v11.5c0 .414.336.75.75.75h5.5a.75.75 0 0 0 .75-.75v-2a.75.75 0 0 1 1.5 0v2A2.25 2.25 0 0 1 10.75 18h-5.5A2.25 2.25 0 0 1 3 15.75V4.25Z"
                    clipRule="evenodd"
                  />
                  <path
                    fillRule="evenodd"
                    d="M19 10a.75.75 0 0 0-.75-.75H8.704l1.048-.943a.75.75 0 1 0-1.004-1.114l-2.5 2.25a.75.75 0 0 0 0 1.114l2.5 2.25a.75.75 0 1 0 1.004-1.114l-1.048-.943h9.546A.75.75 0 0 0 19 10Z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Help & Safety Dialog */}
      <HelpSafetyDialog open={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* Logout Confirmation Dialog */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          onClick={() => !isLoggingOut && setConfirmOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm space-y-4 rounded-3xl border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-card"
          >
            <div>
              <h2
                id="logout-confirm-title"
                className="text-lg font-bold text-[var(--d2-ink,var(--ink))]"
              >
                Are you sure you want to log out?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted,var(--muted))]">
                Your session will end, active chats and calls will close, and
                any temporary Vanish Mode messages will be cleared.
              </p>
            </div>

            {logoutError && (
              <StatusBanner variant="error" message={logoutError} />
            )}

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => setConfirmOpen(false)}
                className="flex-1 rounded-xl border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))] px-4 py-2.5 text-sm font-semibold text-[var(--d2-ink,var(--ink))] transition-colors hover:opacity-90 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleConfirmLogout}
                className="flex-1 rounded-[10px] bg-[var(--d2-danger-soft,var(--pink-soft))] px-4 py-2.5 text-sm font-semibold text-[var(--d2-danger,var(--pink))] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isLoggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
