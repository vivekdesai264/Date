"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth/AuthContext";
import { OtpInput } from "@/components/ui/OtpInput";
import api, { ApiError } from "@/lib/api";
import type { PartnerUser } from "@/lib/types";

// ─── Schemas ────────────────────────────────────────────────────────────────

const emailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const phoneSchema = z.object({
  phone: z
    .string()
    .regex(/^\d{10}$/, "Enter a valid 10-digit mobile number"),
});

type EmailFormValues = z.infer<typeof emailSchema>;
type PhoneFormValues = z.infer<typeof phoneSchema>;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

const MAX_RESENDS = 3;
const OTP_RESEND_COOLDOWN = 30; // seconds

// ─── Component ───────────────────────────────────────────────────────────────

type TabId = "email" | "otp";

export default function PartnerLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setSession } = useAuth();

  const [activeTab, setActiveTab] = useState<TabId>("email");

  // Shared error state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [networkError, setNetworkError] = useState(false);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Email tab state
  const [emailSubmitting, setEmailSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // OTP tab state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [resendCooldown, setResendCooldown] = useState(0);
  const resendTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
  });

  const phoneForm = useForm<PhoneFormValues>({
    resolver: zodResolver(phoneSchema),
  });

  // ── Countdown (lockout / rate-limit) ──────────────────────────────────────
  const startCountdown = useCallback((seconds: number) => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(seconds);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(countdownRef.current!);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
      if (resendTimerRef.current) clearInterval(resendTimerRef.current);
    };
  }, []);

  // ── OTP resend cooldown ────────────────────────────────────────────────────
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

  // ── Error handler ─────────────────────────────────────────────────────────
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
          startCountdown(retryAfter);
          setErrorMessage(
            `Account temporarily locked. Try again in ${minutes} minute${minutes !== 1 ? "s" : ""} or contact support.`,
          );
        } else if (err.status === 429) {
          const retryAfter =
            typeof (err.details as Record<string, unknown>)?.retry_after === "number"
              ? ((err.details as Record<string, unknown>).retry_after as number)
              : 60;
          startCountdown(retryAfter);
          setErrorMessage(`Too many attempts. Please wait ${formatCountdown(retryAfter)} before trying again.`);
        } else if (err.status === 401 || err.status === 400) {
          if (activeTab === "email") {
            setErrorMessage("Email or password is incorrect.");
          } else {
            setErrorMessage("Invalid or expired OTP code. Please try again.");
          }
        } else if (err.status >= 500) {
          setNetworkError(true);
        } else {
          setErrorMessage(err.message || "Something went wrong. Please try again.");
        }
      } else {
        // Network/fetch error
        setNetworkError(true);
      }
    },
    [activeTab, startCountdown],
  );

  // ── Redirect helper ───────────────────────────────────────────────────────
  const redirectAfterLogin = useCallback(
    (venueUser: PartnerUser) => {
      setSession(
        venueUser,
        new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
        true,
      );
      const returnTo = searchParams.get("return_to");
      if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
        router.replace(returnTo);
      } else {
        router.replace("/partner");
      }
    },
    [router, searchParams, setSession],
  );

  // ── Email/Password submit ─────────────────────────────────────────────────
  const onEmailSubmit = async (values: EmailFormValues) => {
    setErrorMessage(null);
    setNetworkError(false);
    setEmailSubmitting(true);
    try {
      const res = await api.partnerLogin(values.email, values.password);
      redirectAfterLogin(res.venue_user);
    } catch (err) {
      handleApiError(err);
    } finally {
      setEmailSubmitting(false);
    }
  };

  // ── OTP: Send ─────────────────────────────────────────────────────────────
  const onSendOtp = async () => {
    const valid = await phoneForm.trigger("phone");
    if (!valid) return;
    const phone = phoneForm.getValues("phone");

    setErrorMessage(null);
    setNetworkError(false);
    setOtpSending(true);
    try {
      await api.partnerSendOtp("+91" + phone);
      setOtpSent(true);
      setOtpCode("");
      startResendCooldown();
    } catch (err) {
      handleApiError(err);
    } finally {
      setOtpSending(false);
    }
  };

  // ── OTP: Resend ───────────────────────────────────────────────────────────
  const onResendOtp = async () => {
    if (resendCount >= MAX_RESENDS || resendCooldown > 0) return;
    const phone = phoneForm.getValues("phone");

    setErrorMessage(null);
    setNetworkError(false);
    setOtpSending(true);
    try {
      await api.partnerSendOtp("+91" + phone);
      setResendCount((c) => c + 1);
      setOtpCode("");
      startResendCooldown();
    } catch (err) {
      handleApiError(err);
    } finally {
      setOtpSending(false);
    }
  };

  // ── OTP: Verify ───────────────────────────────────────────────────────────
  const onVerifyOtp = async () => {
    if (otpCode.length !== 6) {
      setErrorMessage("Please enter all 6 digits of your OTP.");
      return;
    }
    const phone = phoneForm.getValues("phone");

    setErrorMessage(null);
    setNetworkError(false);
    setOtpVerifying(true);
    try {
      const res = await api.partnerVerifyOtp("+91" + phone, otpCode);
      redirectAfterLogin(res.venue_user);
    } catch (err) {
      handleApiError(err);
    } finally {
      setOtpVerifying(false);
    }
  };

  const switchTab = (tab: TabId) => {
    setActiveTab(tab);
    setErrorMessage(null);
    setNetworkError(false);
    setCountdown(null);
    if (countdownRef.current) clearInterval(countdownRef.current);
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-100 mb-4"
            aria-hidden="true"
          >
            <span className="text-2xl">🌸</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 leading-snug">
            Welcome to Safe Companionship
            <br />
            <span className="text-rose-600">Partner Network</span>
          </h1>
          <p className="mt-1 text-sm text-gray-500">Sign in to your venue dashboard</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {/* Tabs */}
          <div
            className="flex rounded-xl bg-gray-50 p-1 mb-6"
            role="tablist"
            aria-label="Sign-in method"
          >
            <button
              role="tab"
              aria-selected={activeTab === "email"}
              aria-controls="tab-panel-email"
              id="tab-email"
              onClick={() => switchTab("email")}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                activeTab === "email"
                  ? "bg-white text-rose-700 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Email &amp; Password
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "otp"}
              aria-controls="tab-panel-otp"
              id="tab-otp"
              onClick={() => switchTab("otp")}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                activeTab === "otp"
                  ? "bg-white text-rose-700 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Mobile OTP
            </button>
          </div>

          {/* Error / network banner */}
          <div aria-live="polite" aria-atomic="true">
            {networkError && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2 text-sm text-amber-800">
                <span aria-hidden="true">⚠️</span>
                <span>
                  Network error. Please check your connection and{" "}
                  <button
                    type="button"
                    className="underline font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
                    onClick={() => setNetworkError(false)}
                  >
                    try again
                  </button>
                  .
                </span>
              </div>
            )}

            {!networkError && errorMessage && (
              <div
                className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                role="alert"
              >
                {errorMessage}
                {countdown !== null && (
                  <span className="ml-1 font-semibold">({formatCountdown(countdown)})</span>
                )}
              </div>
            )}
          </div>

          {/* ── Tab: Email & Password ── */}
          <div
            id="tab-panel-email"
            role="tabpanel"
            aria-labelledby="tab-email"
            hidden={activeTab !== "email"}
          >
            <form onSubmit={emailForm.handleSubmit(onEmailSubmit)} noValidate>
              {/* Email */}
              <div className="mb-4">
                <label
                  htmlFor="partner-email"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Email
                </label>
                <input
                  id="partner-email"
                  type="email"
                  autoComplete="username"
                  {...emailForm.register("email")}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent aria-invalid:border-red-400"
                  aria-invalid={emailForm.formState.errors.email ? "true" : "false"}
                  aria-describedby={emailForm.formState.errors.email ? "partner-email-error" : undefined}
                />
                {emailForm.formState.errors.email && (
                  <p id="partner-email-error" className="mt-1 text-xs text-red-600">
                    {emailForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="mb-5">
                <label
                  htmlFor="partner-password"
                  className="block text-sm font-medium text-gray-700 mb-1"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="partner-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    {...emailForm.register("password")}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent aria-invalid:border-red-400"
                    aria-invalid={emailForm.formState.errors.password ? "true" : "false"}
                    aria-describedby={
                      emailForm.formState.errors.password ? "partner-password-error" : undefined
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-r-xl"
                  >
                    <span aria-hidden="true">{showPassword ? "🙈" : "👁"}</span>
                  </button>
                </div>
                {emailForm.formState.errors.password && (
                  <p id="partner-password-error" className="mt-1 text-xs text-red-600">
                    {emailForm.formState.errors.password.message}
                  </p>
                )}
                <div className="mt-1.5 text-right">
                  <Link
                    href="/partner/forgot-password"
                    className="text-xs text-rose-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <button
                type="submit"
                disabled={emailSubmitting || countdown !== null}
                className="w-full py-2.5 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {emailSubmitting ? "Signing in…" : "Sign in"}
              </button>

              <button
                type="button"
                onClick={() => {
                  emailForm.setValue("email", "owner@hummingtree.in");
                  emailForm.setValue("password", "CafePassword123!");
                  onEmailSubmit({ email: "owner@hummingtree.in", password: "CafePassword123!" });
                }}
                className="mt-3 w-full py-2.5 px-4 border border-dashed border-purple-400 text-purple-700 hover:bg-purple-50 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                ⚡ Quick Demo Login (Venue Owner)
              </button>
            </form>
          </div>

          {/* ── Tab: Mobile OTP ── */}
          <div
            id="tab-panel-otp"
            role="tabpanel"
            aria-labelledby="tab-otp"
            hidden={activeTab !== "otp"}
          >
            {!otpSent ? (
              /* Phone number entry */
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSendOtp();
                }}
                noValidate
              >
                <div className="mb-5">
                  <label
                    htmlFor="partner-phone"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Mobile Number
                  </label>
                  <div className="flex">
                    <span
                      className="inline-flex items-center px-3 border border-r-0 border-gray-300 rounded-l-xl bg-gray-50 text-gray-500 text-sm font-medium"
                      aria-label="Country code India +91"
                    >
                      🇮🇳 +91
                    </span>
                    <input
                      id="partner-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit number"
                      autoComplete="tel-national"
                      {...phoneForm.register("phone")}
                      className="flex-1 border border-gray-300 rounded-r-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent aria-invalid:border-red-400 min-w-0"
                      aria-invalid={phoneForm.formState.errors.phone ? "true" : "false"}
                      aria-describedby={
                        phoneForm.formState.errors.phone ? "partner-phone-error" : undefined
                      }
                    />
                  </div>
                  {phoneForm.formState.errors.phone && (
                    <p id="partner-phone-error" className="mt-1 text-xs text-red-600">
                      {phoneForm.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={otpSending || countdown !== null}
                  className="w-full py-2.5 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {otpSending ? "Sending…" : "Send OTP"}
                </button>
              </form>
            ) : (
              /* OTP entry */
              <div>
                <p className="text-sm text-gray-600 mb-4 text-center">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-semibold text-gray-800">
                    +91 {phoneForm.getValues("phone")}
                  </span>
                </p>

                <OtpInput
                  length={6}
                  value={otpCode}
                  onChange={setOtpCode}
                  disabled={otpVerifying}
                  autoFocus
                />

                <button
                  type="button"
                  onClick={onVerifyOtp}
                  disabled={otpVerifying || otpCode.length !== 6 || countdown !== null}
                  className="mt-5 w-full py-2.5 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {otpVerifying ? "Verifying…" : "Verify & Sign in"}
                </button>

                {/* Resend section */}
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
                      disabled={otpSending}
                      className="text-rose-600 hover:underline font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded disabled:opacity-50"
                    >
                      Resend OTP
                      <span className="ml-1 text-xs text-gray-400">
                        ({MAX_RESENDS - resendCount} left)
                      </span>
                    </button>
                  )}
                </div>

                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtpCode("");
                      setResendCount(0);
                      setResendCooldown(0);
                      setErrorMessage(null);
                    }}
                    className="text-xs text-gray-400 hover:text-gray-600 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded"
                  >
                    Change number
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-gray-400 mt-5">
          By signing in, you agree to our{" "}
          <a href="/terms" className="underline hover:text-gray-600">
            Terms
          </a>{" "}
          &amp;{" "}
          <a href="/privacy" className="underline hover:text-gray-600">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}
