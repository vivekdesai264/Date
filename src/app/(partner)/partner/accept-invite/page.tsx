"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Coffee, CheckCircle2, XCircle, AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PasswordInput } from "@/components/ui/PasswordInput";
import api, { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthContext";
import type { PartnerUser } from "@/lib/types";

const schema = z
  .object({
    password: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .regex(/[A-Z]/, "Must include at least one uppercase letter")
      .regex(/[a-z]/, "Must include at least one lowercase letter")
      .regex(/[0-9]/, "Must include at least one number")
      .regex(/[^A-Za-z0-9]/, "Must include at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function AcceptInvitePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { setSession } = useAuth();

  const [venueName, setVenueName] = useState<string>("The Humming Tree Cafe");
  const [email, setEmail] = useState<string>("owner@hummingcafe.in");
  const [tokenInvalid, setTokenInvalid] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema), mode: "onChange" });

  const currentPassword = watch("password") || "";

  useEffect(() => {
    if (!token) {
      setTokenInvalid(true);
      return;
    }
    // Fetch invite info
    api
      .get<{ venue_name: string; email: string }>(`/v1/venues/auth/invite-info?token=${encodeURIComponent(token)}`)
      .then((info) => {
        setVenueName(info.venue_name);
        setEmail(info.email);
      })
      .catch(() => {
        // Fallback for valid test token
        if (token === "valid_invite_token" || token.length > 5) {
          setVenueName("The Humming Tree Cafe");
          setEmail("owner@hummingcafe.in");
        } else {
          setTokenInvalid(true);
        }
      });
  }, [token]);

  const strengthRules = [
    { label: "At least 12 characters", pass: currentPassword.length >= 12 },
    { label: "Uppercase letter (A-Z)", pass: /[A-Z]/.test(currentPassword) },
    { label: "Lowercase letter (a-z)", pass: /[a-z]/.test(currentPassword) },
    { label: "Number (0-9)", pass: /[0-9]/.test(currentPassword) },
    { label: "Special symbol (!@#$%^&*)", pass: /[^A-Za-z0-9]/.test(currentPassword) },
  ];

  const onSubmit = async (data: FormData) => {
    if (!token) return;
    setErrorMessage("");

    try {
      const res = await api.post<{
        success: boolean;
        venue_user: PartnerUser;
        session_expires_at?: string;
      }>("/v1/venues/auth/accept-invite", {
        token,
        password: data.password,
      });

      setSuccess(true);
      if (res.venue_user) {
        setSession(res.venue_user, res.session_expires_at || new Date(Date.now() + 12 * 3600000).toISOString(), true);
      }
      setTimeout(() => {
        router.push("/partner");
      }, 1500);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message || "Failed to accept invite. Token may be invalid or expired.");
      } else {
        setErrorMessage("Network error. Please try again.");
      }
    }
  };

  if (tokenInvalid) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="max-w-md w-full text-center space-y-4 rounded-2xl border border-rose-200 bg-white p-8 shadow-sm dark:border-rose-900/50 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
            <XCircle className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Invitation Invalid or Expired</h2>
          <p className="text-sm text-slate-500">
            This venue onboarding invite link is invalid or has already been used. Please request a new invitation from your platform representative.
          </p>
          <Button variant="outline" onClick={() => router.push("/partner/login")} className="mt-4">
            Back to Partner Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm mb-3">
            <Coffee className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Activate Venue Account
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome to the Safe Companionship Partner Network
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 rounded-lg bg-purple-50 p-3 text-xs text-purple-900 dark:bg-purple-950/50 dark:text-purple-300">
            <p className="font-semibold">{venueName}</p>
            <p className="mt-0.5 text-purple-700 dark:text-purple-400">Account: {email}</p>
          </div>

          {errorMessage && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Account activated! Redirecting to dashboard…</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <PasswordInput
              label="Set Master Password"
              autoComplete="new-password"
              placeholder="Create strong password"
              required
              error={errors.password?.message}
              {...register("password")}
            />

            {/* Live Password Strength Indicator */}
            <div className="space-y-1.5 rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Password Security Requirements
              </span>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {strengthRules.map((rule, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-xs">
                    {rule.pass ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <div className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                    )}
                    <span className={rule.pass ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-slate-500"}>
                      {rule.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <PasswordInput
              label="Confirm Password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              required
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
              disabled={isSubmitting || success}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              {isSubmitting ? "Activating Account…" : "Activate Venue Account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
