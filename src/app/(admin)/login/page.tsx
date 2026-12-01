"use client";

import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Shield, AlertCircle, Wifi, LogIn } from "lucide-react";

import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import api from "@/lib/api";
import { ApiError } from "@/lib/types";
import { mfaTokenStore } from "@/lib/auth/mfaTokenStore";
import { isValidRelativeRedirect } from "@/lib/utils";
import type { AdminAuthConfig } from "@/lib/types";

const schema = z.object({
  email: z.string().email("Enter a valid work email address"),
  password: z.string().min(1, "Password is required"),
});
type FormData = z.infer<typeof schema>;

type ErrorKind = "credentials" | "locked" | "rate_limit" | "network" | null;

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("return_to");
  const safeReturn = returnTo && isValidRelativeRedirect(returnTo) ? returnTo : "/";

  const [authConfig, setAuthConfig] = useState<AdminAuthConfig | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [lockCountdown, setLockCountdown] = useState(0);
  const [rlCountdown, setRlCountdown] = useState(0);
  const errorRegionRef = useRef<HTMLDivElement>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    api.getAdminAuthConfig().then(setAuthConfig).catch(() => {});
  }, []);

  const startCountdown = (seconds: number, kind: "locked" | "rate_limit") => {
    setErrorKind(kind);
    let remaining = seconds;
    if (countdownRef.current) clearInterval(countdownRef.current);
    if (kind === "locked") setLockCountdown(remaining);
    else setRlCountdown(remaining);
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      if (kind === "locked") setLockCountdown(remaining);
      else setRlCountdown(remaining);
      if (remaining <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        setErrorKind(null);
      }
    }, 1000);
  };

  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  const onSubmit = async (data: FormData) => {
    setErrorKind(null);
    setErrorMessage("");
    try {
      const res = await api.adminLogin(data.email, data.password);

      if (res.password_change_required) {
        router.push("/reset-password");
        return;
      }
      if (res.mfa_required && res.mfa_token) {
        mfaTokenStore.set(res.mfa_token);
        router.push(`/login/mfa?return_to=${encodeURIComponent(safeReturn)}`);
        return;
      }
      if (res.user) {
        router.push(safeReturn);
      }
    } catch (err: unknown) {
      setValue("password", ""); // SECURITY: always clear password on failure

      if (!(err instanceof ApiError)) {
        setErrorKind("network");
        setErrorMessage("Unable to reach the server. Check your connection and try again.");
        setTimeout(() => errorRegionRef.current?.focus(), 50);
        return;
      }

      if (err.status === 423) {
        const retryAfter = typeof err.details?.retry_after === "number" ? err.details.retry_after : 300;
        const minutes = Math.ceil(retryAfter / 60);
        setErrorMessage(
          `Account temporarily locked. Try again in ${minutes} minute${minutes !== 1 ? "s" : ""} or contact a Super Admin.`,
        );
        startCountdown(retryAfter, "locked");
        setTimeout(() => errorRegionRef.current?.focus(), 50);
        return;
      }

      if (err.status === 429) {
        const retryAfter = typeof err.details?.retry_after === "number" ? err.details.retry_after : 60;
        setErrorMessage(`Too many attempts. Please wait.`);
        startCountdown(retryAfter, "rate_limit");
        setTimeout(() => errorRegionRef.current?.focus(), 50);
        return;
      }

      // All other failures (401 wrong creds, 403 disabled) → generic message per PRD §4.1
      setErrorKind("credentials");
      setErrorMessage("Email or password is incorrect.");
      setTimeout(() => errorRegionRef.current?.focus(), 50);
    }
  };

  const isLimited = errorKind === "locked" || errorKind === "rate_limit";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4 dark:from-slate-950 dark:to-slate-900">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg mb-4">
            <Shield className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Ops Console
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Trust, Safety &amp; Operations
          </p>
        </div>

        {/* Aria-live error region */}
        <div ref={errorRegionRef} aria-live="polite" aria-atomic="true" tabIndex={-1} className="focus:outline-none space-y-2">
          {errorKind === "credentials" && (
            <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {errorKind === "locked" && (
            <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-300">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Account Temporarily Locked</p>
                  <p className="mt-0.5">{errorMessage}</p>
                  {lockCountdown > 0 && (
                    <p className="mt-1 font-mono text-xs">
                      Retry in: {Math.floor(lockCountdown / 60)}:{String(lockCountdown % 60).padStart(2, "0")}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {errorKind === "rate_limit" && (
            <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-300">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Too Many Attempts</p>
                  <p className="mt-0.5">Wait before trying again.</p>
                  {rlCountdown > 0 && (
                    <p className="mt-1 font-mono text-xs">Cooldown: {rlCountdown}s</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {errorKind === "network" && (
            <div role="alert" className="rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <div className="flex items-start gap-2.5">
                <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                <span className="flex-1">{errorMessage}</span>
                <button type="button" onClick={handleSubmit(onSubmit)} className="text-xs font-semibold text-brand-600 hover:text-brand-700">Retry</button>
              </div>
            </div>
          )}
        </div>

        {/* Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Input
              label="Work Email"
              type="email"
              autoComplete="username"
              placeholder="operator@safedate.internal"
              required
              error={errors.email?.message}
              {...register("email")}
            />

            <PasswordInput
              label="Password"
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              error={errors.password?.message}
              {...register("password")}
            />

            <div className="flex justify-end">
              <Link href="/forgot-password" className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              disabled={isSubmitting || isLimited}
              leftIcon={!isSubmitting ? <LogIn className="h-4 w-4" /> : undefined}
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>

            <button
              type="button"
              onClick={() => {
                setValue("email", "demo@safedate.internal");
                setValue("password", "SecurePassword123!");
                onSubmit({ email: "demo@safedate.internal", password: "SecurePassword123!" });
              }}
              className="w-full py-2.5 text-xs font-semibold rounded-lg border border-dashed border-indigo-400/80 text-indigo-600 hover:bg-indigo-50 dark:border-indigo-500/80 dark:text-indigo-400 dark:hover:bg-indigo-950/40 transition-colors flex items-center justify-center gap-1.5"
            >
              <span>⚡ Quick Demo Login (Super Admin)</span>
            </button>

            {authConfig?.sso_enabled && (
              <button
                type="button"
                onClick={() => { window.location.href = "/v1/admin/auth/sso/google"; }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Sign in with Google Workspace
              </button>
            )}
          </form>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Authorised personnel only. Activity is logged.{" "}
          <a href="mailto:support@safedate.internal" className="underline hover:text-slate-700">
            Contact Support
          </a>
        </p>
      </div>
    </div>
  );
}
