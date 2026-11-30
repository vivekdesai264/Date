"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clipboard,
  FlaskConical,
  Pencil,
  Timer,
} from "lucide-react";
import { AUTH_CONFIG } from "@/services/auth/endpoints";
import { AuthServiceError, authService } from "@/services/auth/authService";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import {
  validateEmail,
  validateOtpCode,
} from "@/lib/validation/authValidation";
import { FormField } from "./FormField";
import { OtpInputGroup } from "./OtpInputGroup";
import { StatusBanner } from "./StatusBanner";

interface VerifyEmailFormProps {
  initialEmail?: string;
  mode?: "verify" | "reset";
  createdNotice?: boolean;
}

const RESEND_COOLDOWN_SECONDS = 30;

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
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
  const [hideDemoBox, setHideDemoBox] = useState(false);

  const [otpError, setOtpError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    variant: "error" | "success" | "info" | "warning";
    message: string;
  } | null>(null);

  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const isMockDev = AUTH_CONFIG.mode === "mock";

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
        router.push("/security-check/document-verification");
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

  return (
    <div className="space-y-4 font-sans">
      {/* Recipient Email + Edit Email */}
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[14px] font-bold text-[#1A5FD9]">
          {email || "No email selected"}
        </p>
        <button
          type="button"
          onClick={() => {
            setDraftEmail(email);
            setDraftEmailError(null);
            setEditModalOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-bold text-[#2A2230] transition-colors hover:text-[#1A5FD9]"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>Edit Email</span>
        </button>
      </div>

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

      {/* OTP Form */}
      <form onSubmit={handleVerify} noValidate className="space-y-4">
        <div className="space-y-2.5">
          <span className="block text-[11px] font-bold uppercase tracking-[0.06em] text-[#1A5FD9]">
            VERIFICATION CODE
          </span>

          <OtpInputGroup
            value={otp}
            onChange={(next) => {
              setOtp(next);
              if (otpError) setOtpError(null);
            }}
            disabled={isVerifying}
            hasError={Boolean(otpError)}
          />

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void handlePasteFromClipboard()}
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#2A2230] transition-colors hover:text-[#1A5FD9]"
            >
              <Clipboard className="h-3.5 w-3.5" />
              <span>Paste Code</span>
            </button>
          </div>

          <p className="text-[12px] text-[#6E6570]">
            Your code is valid for 10 minutes.
          </p>

          {otpError && (
            <div
              role="alert"
              className="rounded-[16px] border border-rose-200 bg-rose-50 px-4 py-2.5 text-[13px] font-semibold text-rose-700"
            >
              {otpError}
            </div>
          )}
        </div>

        {/* Dev-Only Local Testing Helper */}
        {isMockDev && demoOtpSnapshot && !hideDemoBox && (
          <div
            className="rounded-[16px] border border-[#CFE0EC] p-3.5 text-[12px]"
            style={{ backgroundColor: FRAME_TOKENS.colors.infoBox }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-[0.04em] text-[#2A2230]">
                <FlaskConical className="h-3.5 w-3.5 text-[#1A5FD9]" />
                <span>DEMO / DEV TESTING (No Real SMTP Sent)</span>
              </div>
              <button
                type="button"
                onClick={() => setHideDemoBox(true)}
                className="text-[12px] font-bold text-[#2A2230] hover:underline"
              >
                Hide
              </button>
            </div>

            <p className="mt-2 font-bold text-[#2A2230]">
              Generated Demo OTP: {demoOtpSnapshot.code} •{" "}
              {demoRemainingSeconds > 0
                ? `Expires in ${formatTimer(demoRemainingSeconds)}`
                : "EXPIRED — tap Resend"}
            </p>

            <p className="mt-1 text-[11px] leading-relaxed text-[#6E6570]">
              QA simulation triggers: 000000 (expired), 888888 (service outage),
              999999 (delivery failed).
            </p>

            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setOtp(demoOtpSnapshot.code);
                  setOtpError(null);
                }}
                className="rounded-full border border-[#E5E0E5] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#2A2230] transition-colors hover:border-[#1A5FD9] hover:text-[#1A5FD9]"
              >
                Fill Demo OTP ({demoOtpSnapshot.code})
              </button>
              <button
                type="button"
                onClick={() => {
                  authService.expireMockOtp?.(email, purpose);
                  refreshDemoSnapshot(email);
                  setBanner({
                    variant: "warning",
                    message:
                      "Demo OTP marked expired. Submit to verify expiry handling or tap Resend Code.",
                  });
                }}
                className="rounded-full border border-[#E5E0E5] bg-white px-3.5 py-1.5 text-[12px] font-bold text-[#6E6570] transition-colors hover:text-[#2A2230]"
              >
                Expire OTP
              </button>
            </div>
          </div>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={otp.length < 6 || isVerifying}
            className={FRAME_TOKENS.layout.pillButtonClass}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isVerifying
                ? "Verifying..."
                : isResetMode
                  ? "Verify Reset Code"
                  : "Verify Email"}
            </span>
          </button>
        </div>

        <div className="space-y-1.5 pt-1 text-center">
          <button
            type="button"
            onClick={() => void handleResend()}
            disabled={countdown > 0 || isResending || isVerifying}
            className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#2A2230] transition-colors hover:text-[#1A5FD9] disabled:cursor-not-allowed disabled:text-[#6E6570]"
          >
            <Timer className="h-4 w-4" />
            <span>
              {isResending
                ? "Sending..."
                : countdown > 0
                  ? `Resend code in ${formatTimer(countdown)}`
                  : "Resend code"}
            </span>
          </button>

          <p className="text-[12px] text-[#6E6570]">
            Can&apos;t find it? Check your spam folder.
          </p>
        </div>
      </form>

      {/* Edit Email Modal Dialog */}
      {editModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-email-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2230]/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-[24px] border border-[#E5E0E5] bg-white p-6 shadow-sm">
            <h2
              id="edit-email-dialog-title"
              className="text-lg font-extrabold text-[#2A2230]"
            >
              Edit Email Address
            </h2>
            <p className="mt-1 text-[13px] leading-relaxed text-[#6E6570]">
              Enter the corrected email address to receive a new 6-digit code.
            </p>

            <form
              onSubmit={(e) => void handleUpdateEmail(e)}
              noValidate
              className="mt-4 space-y-4"
            >
              <FormField
                id="modal-edit-email"
                label="NEW EMAIL ADDRESS"
                required
                error={draftEmailError}
              >
                <input
                  id="modal-edit-email"
                  type="email"
                  value={draftEmail}
                  placeholder="your.name@example.com"
                  onChange={(e) => {
                    setDraftEmail(e.target.value);
                    if (draftEmailError) {
                      setDraftEmailError(
                        validateEmail(e.target.value, "Enter a valid email address")
                      );
                    }
                  }}
                  className={FRAME_TOKENS.layout.inputClass}
                />
              </FormField>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-full border border-[#E5E0E5] bg-white px-4 py-2.5 text-[13px] font-bold text-[#2A2230] hover:bg-[#EFEAF0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResending}
                  className="rounded-full bg-[#1A5FD9] px-5 py-2.5 text-[13px] font-bold text-white hover:bg-[#1552BF] disabled:opacity-60"
                >
                  {isResending ? "Updating..." : "Update & Resend"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
