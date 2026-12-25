"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AUTH_CONFIG } from "@/services/auth/endpoints";
import { AuthServiceError, authService } from "@/services/auth/authService";
import {
  validateEmail,
  validateOtpCode,
} from "@/lib/validation/authValidation";
import { FormField } from "./FormField";
import { OtpInputGroup } from "./OtpInputGroup";
import { StatusBanner } from "./StatusBanner";
import { SubmitButton } from "./SubmitButton";

interface VerifyEmailFormProps {
  initialEmail?: string;
  mode?: "verify" | "reset";
  createdNotice?: boolean;
}

const RESEND_COOLDOWN_SECONDS = 30;

function formatExpiry(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function VerifyEmailForm({
  initialEmail = "",
  mode = "verify",
  createdNotice = false,
}: VerifyEmailFormProps) {
  const router = useRouter();
  const isResetMode = mode === "reset";
  const purpose = isResetMode ? "password-reset" : "verify-email";

  const [email, setEmail] = useState(initialEmail);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [draftEmail, setDraftEmail] = useState(initialEmail);
  const [draftEmailError, setDraftEmailError] = useState<string | null>(null);

  const [otp, setOtp] = useState("");
  const [countdown, setCountdown] = useState(
    initialEmail ? RESEND_COOLDOWN_SECONDS : 0
  );
  const [demoOtpSnapshot, setDemoOtpSnapshot] = useState<{
    code: string;
    expiresAt: number;
  } | null>(null);
  const [demoRemainingSeconds, setDemoRemainingSeconds] = useState<number>(0);

  const [otpError, setOtpError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    variant: "error" | "success" | "info" | "warning";
    message: string;
  } | null>(null);

  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const isMockDev =
    AUTH_CONFIG.mode === "mock" && process.env.NODE_ENV !== "production";

  const refreshDemoSnapshot = React.useCallback(
    (targetEmail: string) => {
      if (!isMockDev || !targetEmail.trim()) {
        setDemoOtpSnapshot(null);
        return;
      }
      const snap = authService.getMockOtpSnapshot?.(targetEmail, purpose) ?? null;
      setDemoOtpSnapshot(snap);
      if (snap) {
        setDemoRemainingSeconds(
          Math.max(0, Math.ceil((snap.expiresAt - Date.now()) / 1000))
        );
      }
    },
    [isMockDev, purpose]
  );

  // Hydrate missing email from active mock session if user navigated directly
  useEffect(() => {
    if (email.trim()) {
      refreshDemoSnapshot(email);
      return;
    }

    let cancelled = false;
    authService
      .getSession()
      .then((session) => {
        if (!cancelled && session.user?.email) {
          setEmail(session.user.email);
          setDraftEmail(session.user.email);
          refreshDemoSnapshot(session.user.email);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [email, refreshDemoSnapshot]);

  // 30-second resend timer + mock OTP TTL display ticker
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
      if (demoOtpSnapshot) {
        setDemoRemainingSeconds(
          Math.max(
            0,
            Math.ceil((demoOtpSnapshot.expiresAt - Date.now()) / 1000)
          )
        );
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [demoOtpSnapshot]);

  const handlePasteFromClipboard = async () => {
    if (!navigator?.clipboard?.readText) {
      setBanner({
        variant: "info",
        message: "Use Ctrl+V / Cmd+V in the first digit box to paste your 6-digit code.",
      });
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      const digits = text.replace(/\D/g, "").slice(0, 6);
      if (digits.length === 6) {
        setOtp(digits);
        setOtpError(null);
        setBanner({
          variant: "info",
          message: "6-digit code pasted from clipboard.",
        });
      } else {
        setBanner({
          variant: "warning",
          message: "No 6-digit code detected in clipboard.",
        });
      }
    } catch {
      setBanner({
        variant: "info",
        message: "Paste directly into the code boxes using Ctrl+V / Cmd+V.",
      });
    }
  };

  const handleVerify = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isVerifying || isResending) return;

    setBanner(null);
    const emailErr = validateEmail(email, "Email is required");
    if (emailErr) {
      setBanner({ variant: "error", message: emailErr });
      setEditModalOpen(true);
      return;
    }

    const nextOtpErr = validateOtpCode(otp);
    setOtpError(nextOtpErr);
    if (nextOtpErr) return;

    setIsVerifying(true);
    try {
      const response = await authService.verifyOtp({
        email: email.trim().toLowerCase(),
        otp,
        purpose,
      });

      if (isResetMode) {
        const token = response.resetToken ?? response.email;
        router.push(
          `/reset-password?email=${encodeURIComponent(
            response.email
          )}&token=${encodeURIComponent(token)}`
        );
      } else {
        router.push("/security-check");
      }
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setOtpError(err.message);
        setBanner({ variant: "error", message: err.message });
      } else {
        setBanner({
          variant: "error",
          message: "Unable to verify code right now. Please try again.",
        });
      }
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || isResending || isVerifying) return;
    setBanner(null);

    const emailErr = validateEmail(email, "Email is required");
    if (emailErr) {
      setEditModalOpen(true);
      return;
    }

    setIsResending(true);
    try {
      const response = await authService.sendOtp({
        email: email.trim().toLowerCase(),
        purpose: isResetMode ? "password-reset" : "resend",
      });
      setOtp("");
      setOtpError(null);
      setCountdown(response.cooldownSeconds ?? RESEND_COOLDOWN_SECONDS);
      refreshDemoSnapshot(response.email);
      setBanner({
        variant: "info",
        message: `New verification code issued to ${response.email}.`,
      });
    } catch (err) {
      setBanner({
        variant: "error",
        message:
          err instanceof AuthServiceError
            ? err.message
            : "Failed to resend verification code. Please try again.",
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const err = validateEmail(draftEmail, "Enter a valid email address");
    setDraftEmailError(err);
    if (err) return;

    const cleanNew = draftEmail.trim().toLowerCase();
    setIsResending(true);
    try {
      if (!isResetMode && authService.updateUnverifiedEmail) {
        await authService.updateUnverifiedEmail({
          currentEmail: email.trim().toLowerCase(),
          updatedEmail: cleanNew,
        });
      } else {
        await authService.sendOtp({
          email: cleanNew,
          purpose: isResetMode ? "password-reset" : "verify-email",
        });
      }

      setEmail(cleanNew);
      setEditModalOpen(false);
      setOtp("");
      setOtpError(null);
      setCountdown(RESEND_COOLDOWN_SECONDS);
      refreshDemoSnapshot(cleanNew);
      setBanner({
        variant: "info",
        message: `Updated recipient email and sent fresh code to ${cleanNew}.`,
      });
    } catch (error) {
      setDraftEmailError(
        error instanceof AuthServiceError
          ? error.message
          : "Could not update recipient email."
      );
    } finally {
      setIsResending(false);
    }
  };

  const handleSwitchAccount = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore logout failure in mock transition
    }
    router.push("/login");
  };

  return (
    <div className="space-y-4 font-helvetica">
      {createdNotice && !isResetMode && (
        <StatusBanner
          variant="success"
          message={
            isMockDev
              ? "Account created! Verify your email using the local Demo OTP below to proceed to Security Check."
              : "Account created! Enter your 6-digit email verification code below to proceed to Security Check."
          }
        />
      )}

      {banner && (
        <StatusBanner variant={banner.variant} message={banner.message} />
      )}

      {/* Recipient Email Display + Edit Email */}
      <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
            Verification target
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-[var(--d2-ink)]">
            {email || "No email selected"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraftEmail(email);
            setDraftEmailError(null);
            setEditModalOpen(true);
          }}
          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 py-1.5 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-pale-lime)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--d2-blue)]"
        >
          Edit email
        </button>
      </div>

      {/* OTP Form */}
      <form onSubmit={handleVerify} noValidate className="space-y-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--d2-ink)]">
              Verification code
            </span>
            <button
              type="button"
              onClick={() => void handlePasteFromClipboard()}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[var(--d2-blue)] underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--d2-blue)]"
            >
              Paste code
            </button>
          </div>

          <OtpInputGroup
            value={otp}
            onChange={(next) => {
              setOtp(next);
              if (otpError) setOtpError(null);
            }}
            disabled={isVerifying}
            hasError={Boolean(otpError)}
          />

          {otpError ? (
            <div
              role="alert"
              className="rounded-[12px] border border-[var(--d2-danger)]/25 bg-[var(--d2-danger-soft)] px-4 py-3 text-xs text-[var(--d2-danger)]"
            >
              <p className="font-bold">Code not accepted</p>
              <p className="mt-0.5 leading-relaxed">{otpError}</p>
            </div>
          ) : (
            <p className="text-center text-xs text-[var(--d2-muted)]">
              The code expires in 10 minutes.
            </p>
          )}
        </div>

        <SubmitButton
          isLoading={isVerifying}
          loadingText="Verifying..."
          disabled={otp.trim().length < 6}
        >
          {isResetMode ? "Verify reset code" : "Verify email"}
        </SubmitButton>
      </form>

      {/* Resend Timer Row */}
      <div className="flex flex-col items-center justify-between gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 py-3 text-xs sm:flex-row">
        <span className="text-[var(--d2-muted)]">
          Use the latest email if you requested a new code.
        </span>
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={countdown > 0 || isResending || isVerifying}
          className="cursor-pointer font-semibold text-[var(--d2-blue)] transition-colors hover:underline disabled:cursor-not-allowed disabled:text-[var(--d2-muted)] disabled:no-underline"
        >
          {isResending
            ? "Sending..."
            : countdown > 0
              ? `Resend code in ${countdown}s`
              : "Resend code"}
        </button>
      </div>

      {!isResetMode && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void handleSwitchAccount()}
            className="cursor-pointer text-xs font-medium text-[var(--d2-muted)] underline-offset-4 transition-colors hover:text-[var(--d2-ink)] hover:underline"
          >
            Switch account
          </button>
        </div>
      )}

      {/* Dev-Only Local Testing Helper (never rendered in API/prod) */}
      {isMockDev && demoOtpSnapshot && (
        <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-[var(--d2-pale-lime-ink)]">
              Demo OTP Code (Mock Testing Only):{" "}
              <code className="rounded bg-[var(--d2-card)] px-2 py-0.5 font-mono text-sm font-bold text-[var(--d2-blue)]">
                {demoOtpSnapshot.code}
              </code>
            </span>
            <span className="font-semibold text-[var(--d2-pale-lime-ink)]">
              {demoRemainingSeconds > 0
                ? `Expires in ${formatExpiry(demoRemainingSeconds)}`
                : "Expired"}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setOtp(demoOtpSnapshot.code);
                setOtpError(null);
              }}
              className="cursor-pointer rounded-[10px] bg-[var(--d2-lime)] px-3 py-1.5 text-xs font-semibold text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)]"
            >
              Fill Demo OTP
            </button>
            <button
              type="button"
              onClick={() => {
                authService.expireMockOtp?.(email, purpose);
                refreshDemoSnapshot(email);
                setBanner({
                  variant: "warning",
                  message:
                    "Demo OTP marked expired. Submit to verify expiry handling or tap Resend code.",
                });
              }}
              className="cursor-pointer rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 py-1.5 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)]"
            >
              Expire OTP (Test)
            </button>
          </div>
        </div>
      )}

      {/* Edit Email Modal Dialog */}
      {editModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-email-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6">
            <h2
              id="edit-email-dialog-title"
              className="text-lg font-bold tracking-tight text-[var(--d2-ink)]"
            >
              Edit email address
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
              Enter the corrected email address to receive a new 6-digit code.
            </p>

            <form
              onSubmit={(e) => void handleUpdateEmail(e)}
              noValidate
              className="mt-4 space-y-4"
            >
              <FormField
                id="modal-edit-email"
                label="New email address"
                required
                labelVariant="sentence"
                showRequiredMark={false}
                error={draftEmailError}
              >
                <input
                  id="modal-edit-email"
                  type="email"
                  value={draftEmail}
                  placeholder="you@example.com"
                  onChange={(e) => {
                    setDraftEmail(e.target.value);
                    if (draftEmailError) {
                      setDraftEmailError(
                        validateEmail(e.target.value, "Enter a valid email address")
                      );
                    }
                  }}
                  className="date2-input-base"
                />
              </FormField>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="cursor-pointer rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResending}
                  className="cursor-pointer rounded-[10px] bg-[var(--d2-lime)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)] disabled:opacity-60"
                >
                  {isResending ? "Updating..." : "Update & resend"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
