"use client";

import React, { useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, AlertCircle, KeyRound, ChevronLeft } from "lucide-react";
import { OtpInput } from "@/components/ui/OtpInput";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import api from "@/lib/api";
import { ApiError } from "@/lib/types";
import { mfaTokenStore } from "@/lib/auth/mfaTokenStore";
import { isValidRelativeRedirect } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthContext";

type Step = "totp" | "recovery";
const MAX_ATTEMPTS = 5;

export default function MfaPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("return_to");
  const safeReturn = returnTo && isValidRelativeRedirect(returnTo) ? returnTo : "/";
  const { setSession } = useAuth();

  const [step, setStep] = useState<Step>("totp");
  const [otpValue, setOtpValue] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  const handleExpiredToken = () => {
    mfaTokenStore.clear();
    setErrorMessage("Your verification session expired. Redirecting to sign in…");
    setTimeout(() => errorRef.current?.focus(), 50);
    setTimeout(() => router.push("/login"), 2200);
  };

  const handleSubmit = async () => {
    const mfaToken = mfaTokenStore.get();
    if (!mfaToken) { handleExpiredToken(); return; }

    const code = step === "recovery" ? recoveryCode.trim() : otpValue;
    if (!code) {
      setErrorMessage(step === "recovery" ? "Enter your recovery code." : "Enter the 6-digit code.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const res = await api.adminMfaVerify(mfaToken, code, step === "recovery");
      mfaTokenStore.clear();
      setSession(res.user, res.session_expires_at, false);
      router.push(safeReturn);
    } catch (err: unknown) {
      setOtpValue("");

      if (!(err instanceof ApiError)) {
        setErrorMessage("Network error. Try again.");
        setTimeout(() => errorRef.current?.focus(), 50);
        setIsSubmitting(false);
        return;
      }

      if (err.code === "AUTH_MFA_EXPIRED") {
        handleExpiredToken();
        setIsSubmitting(false);
        return;
      }

      if (err.code === "AUTH_MFA_FAILED") {
        const left =
          typeof err.details?.attempts_left === "number"
            ? err.details.attempts_left
            : attemptsLeft - 1;
        setAttemptsLeft(left);
        if (left <= 0) {
          mfaTokenStore.clear();
          setErrorMessage("Too many failed attempts. Redirecting to sign in…");
          setTimeout(() => router.push("/login"), 2000);
        } else {
          setErrorMessage(`Invalid code. ${left} attempt${left !== 1 ? "s" : ""} remaining.`);
        }
        setTimeout(() => errorRef.current?.focus(), 50);
        setIsSubmitting(false);
        return;
      }

      setErrorMessage(err.message || "Verification failed.");
      setTimeout(() => errorRef.current?.focus(), 50);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 dark:from-slate-950 dark:to-slate-900">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg mb-4">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {step === "recovery" ? "Recovery Code" : "Two-Factor Auth"}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {step === "totp"
              ? "Enter the 6-digit code from your authenticator app"
              : "Enter one of your one-time recovery codes"}
          </p>
        </div>

        <div ref={errorRef} aria-live="polite" aria-atomic="true" tabIndex={-1} className="focus:outline-none">
          {errorMessage && (
            <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-5">
          {step === "totp" ? (
            <>
              <OtpInput value={otpValue} onChange={setOtpValue} disabled={isSubmitting} autoFocus />
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => { setStep("recovery"); setOtpValue(""); setErrorMessage(""); }}
                  className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                >
                  Use a recovery code instead
                </button>
              </div>
            </>
          ) : (
            <Input
              label="Recovery Code"
              placeholder="RECOVERY-XXXX-XXXX"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
              autoComplete="one-time-code"
              hint="Single-use backup code from your MFA setup"
            />
          )}

          <Button
            type="button"
            variant="primary"
            className="w-full"
            isLoading={isSubmitting}
            disabled={isSubmitting || (step === "totp" ? otpValue.length < 6 : !recoveryCode.trim())}
            onClick={handleSubmit}
            leftIcon={<KeyRound className="h-4 w-4" />}
          >
            Verify &amp; Continue
          </Button>

          <button
            type="button"
            onClick={() => { mfaTokenStore.clear(); router.push("/login"); }}
            className="flex w-full items-center justify-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </button>
        </div>

        {attemptsLeft < MAX_ATTEMPTS && attemptsLeft > 0 && (
          <p className="text-center text-xs text-amber-600 dark:text-amber-400">
            {attemptsLeft} attempt{attemptsLeft !== 1 ? "s" : ""} remaining.
          </p>
        )}
      </div>
    </div>
  );
}
