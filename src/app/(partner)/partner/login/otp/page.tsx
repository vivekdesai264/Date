"use client";

/**
 * Standalone OTP verification page.
 * Handles direct-link scenarios where the user navigates here after OTP has
 * already been sent from /partner/login.
 *
 * URL: /partner/login/otp?phone=9876543210
 * If `phone` is missing (direct navigation without context) the page shows
 * a prompt to go back to login.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthContext";
import { OtpInput } from "@/components/ui/OtpInput";
import api, { ApiError } from "@/lib/api";
import type { PartnerUser } from "@/lib/types";

const OTP_RESEND_COOLDOWN = 30;
const MAX_RESENDS = 3;

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function PartnerOtpPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();

  const rawPhone = searchParams.get("phone") ?? "";
  // phone is the 10-digit part; full number includes +91
  const fullPhone = rawPhone.startsWith("+91") ? rawPhone : rawPhone ? "+91" + rawPhone : "";
  const displayPhone = rawPhone.startsWith("+91") ? rawPhone : rawPhone ? "+91 " + rawPhone : "";

  const [otpCode, setOtpCode] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(OTP_RESEND_COOLDOWN);
  const [lockoutCountdown, setLockoutCountdown] = useState<number | null>(null);

  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lockoutTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // Start initial resend cooldown automatically (OTP was just sent)
    startResendCooldown();
    return () => {
      if (resendTimerRef.current) clearInterval(resendTimerRef.current);
      if (lockoutTimerRef.current) clearInterval(lockoutTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startResendCooldown = useCallback(() => {
    if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    setResendCooldown(OTP_RESEND_COOLDOWN);
    resendTimerRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(resendTimerRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const startLockoutCountdown = useCallback((seconds: number) => {
    if (lockoutTimerRef.current) clearInterval(lockoutTimerRef.current);
    setLockoutCountdown(seconds);
    lockoutTimerRef.current = setInterval(() => {
      setLockoutCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(lockoutTimerRef.current!);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const redirectAfterLogin = useCallback(
    (venueUser: PartnerUser) => {
      setSession(venueUser, new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(), true);
      const returnTo = searchParams.get("return_to");
      if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
        router.replace(returnTo);
      } else {
        router.replace("/partner");
      }
    },
    [router, searchParams, setSession],
  );

  const handleApiError = useCallback(
    (err: unknown) => {
      setNetworkError(false);
      if (err instanceof ApiError) {
        if (err.status === 423) {
          const retryAfter =
            typeof (err.details as Record<string, unknown>)?.retry_after === "number"
              ? ((err.details as Record<string, unknown>).retry_after as number)
              : 300;
          const minutes = Math.ceil(retryAfter / 60);
          startLockoutCountdown(retryAfter);
          setErrorMessage(
            `Account temporarily locked. Try again in ${minutes} minute${minutes !== 1 ? "s" : ""} or contact support.`,
          );
        } else if (err.status === 429) {
          const retryAfter =
            typeof (err.details as Record<string, unknown>)?.retry_after === "number"
              ? ((err.details as Record<string, unknown>).retry_after as number)
              : 60;
          startLockoutCountdown(retryAfter);
          setErrorMessage(`Too many attempts. Please wait ${formatCountdown(retryAfter)}.`);
        } else if (err.status === 401 || err.status === 400) {
          setErrorMessage("Invalid or expired OTP. Please try again.");
        } else if (err.status >= 500) {
          setNetworkError(true);
        } else {
          setErrorMessage(err.message || "Something went wrong. Please try again.");
        }
      } else {
        setNetworkError(true);
      }
    },
    [startLockoutCountdown],
  );

  const onVerifyOtp = async () => {
    if (otpCode.length !== 6) {
      setErrorMessage("Please enter all 6 digits.");
      return;
    }
    setErrorMessage(null);
    setNetworkError(false);
    setVerifying(true);
    try {
      const res = await api.partnerVerifyOtp(fullPhone, otpCode);
      redirectAfterLogin(res.venue_user);
    } catch (err) {
      handleApiError(err);
    } finally {
      setVerifying(false);
    }
  };

  const onResendOtp = async () => {
    if (resendCount >= MAX_RESENDS || resendCooldown > 0 || !fullPhone) return;
    setErrorMessage(null);
    setNetworkError(false);
    setSending(true);
    try {
      await api.partnerSendOtp(fullPhone);
      setResendCount((c) => c + 1);
      setOtpCode("");
      startResendCooldown();
    } catch (err) {
      handleApiError(err);
    } finally {
      setSending(false);
    }
  };

  if (!fullPhone) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm text-center">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <p className="text-gray-600 mb-4">
              No phone number found. Please start from the login page.
            </p>
            <Link
              href="/partner/login"
              className="inline-block py-2 px-6 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-100 mb-4"
            aria-hidden="true"
          >
            <span className="text-2xl">🔑</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900">Verify your number</h1>
          <p className="mt-1 text-sm text-gray-500">
            OTP sent to <span className="font-semibold text-gray-700">{displayPhone}</span>
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {/* Errors */}
          <div aria-live="polite" aria-atomic="true">
            {networkError && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2 text-sm text-amber-800">
                <span aria-hidden="true">⚠️</span>
                <span>
                  Network error.{" "}
                  <button
                    type="button"
                    className="underline font-medium"
                    onClick={() => setNetworkError(false)}
                  >
                    Try again
                  </button>
                </span>
              </div>
            )}
            {!networkError && errorMessage && (
              <div
                className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {errorMessage}
                {lockoutCountdown !== null && (
                  <span className="ml-1 font-semibold">({formatCountdown(lockoutCountdown)})</span>
                )}
              </div>
            )}
          </div>

          <OtpInput
            length={6}
            value={otpCode}
            onChange={setOtpCode}
            disabled={verifying}
            autoFocus
          />

          <button
            type="button"
            onClick={onVerifyOtp}
            disabled={verifying || otpCode.length !== 6 || lockoutCountdown !== null}
            className="mt-5 w-full py-2.5 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {verifying ? "Verifying…" : "Verify & Sign in"}
          </button>

          {/* Resend */}
          <div className="mt-4 text-center text-sm">
            {resendCount >= MAX_RESENDS ? (
              <p className="text-red-600 text-xs font-medium">
                Max resends reached. Contact support.
              </p>
            ) : resendCooldown > 0 ? (
              <p className="text-gray-500">
                Resend OTP in{" "}
                <span className="font-semibold tabular-nums">{resendCooldown}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={onResendOtp}
                disabled={sending}
                className="text-rose-600 hover:underline font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded disabled:opacity-50"
              >
                Resend OTP
                <span className="ml-1 text-xs text-gray-400">({MAX_RESENDS - resendCount} left)</span>
              </button>
            )}
          </div>

          <div className="mt-3 text-center">
            <Link
              href="/partner/login"
              className="text-xs text-gray-400 hover:text-gray-600 underline"
            >
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
