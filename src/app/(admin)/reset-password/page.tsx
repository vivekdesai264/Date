"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter, useSearchParams } from "next/navigation";

// ─── Password strength ────────────────────────────────────────────────────────

interface StrengthRule {
  label: string;
  test: (pw: string) => boolean;
}

const strengthRules: StrengthRule[] = [
  { label: "At least 12 characters", test: (pw) => pw.length >= 12 },
  { label: "Uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { label: "Number", test: (pw) => /[0-9]/.test(pw) },
  { label: "Symbol (e.g. !@#$%)", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

function PasswordStrengthIndicator({ password }: { password: string }) {
  const passed = strengthRules.filter((r) => r.test(password)).length;
  const levels = ["", "Very weak", "Weak", "Fair", "Strong", "Very strong"];
  const colors = [
    "bg-gray-200",
    "bg-red-500",
    "bg-orange-400",
    "bg-yellow-400",
    "bg-green-400",
    "bg-green-600",
  ];

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i <= passed ? colors[passed] : "bg-gray-200"
            }`}
          />
        ))}
      </div>
      {password && (
        <p className="text-xs text-gray-500 mb-1">{levels[passed]}</p>
      )}
      <ul className="space-y-0.5">
        {strengthRules.map((rule) => (
          <li
            key={rule.label}
            className={`text-xs flex items-center gap-1 ${
              rule.test(password) ? "text-green-600" : "text-gray-400"
            }`}
          >
            <span aria-hidden="true">{rule.test(password) ? "✓" : "○"}</span>
            {rule.label}
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const schema = z
  .object({
    password: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[a-z]/, "Must contain a lowercase letter")
      .regex(/[0-9]/, "Must contain a number")
      .regex(/[^A-Za-z0-9]/, "Must contain a symbol"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

// ─── Component ────────────────────────────────────────────────────────────────

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [tokenError, setTokenError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const passwordValue = watch("password", "");

  useEffect(() => {
    if (!token) {
      setTokenError("No reset token provided. Please use the link from your email.");
    }
  }, [token]);

  const onSubmit = async (values: FormValues) => {
    if (!token) return;
    setServerError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/v1/admin/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: values.password }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => router.push("/login"), 3000);
        return;
      }

      const code = data?.code ?? "";
      if (code === "TOKEN_INVALID" || code === "TOKEN_EXPIRED" || res.status === 400) {
        setTokenError(
          code === "TOKEN_EXPIRED"
            ? "This reset link has expired. Please request a new one."
            : "This reset link is invalid or has already been used."
        );
      } else {
        setServerError(data?.message ?? "Something went wrong. Please try again.");
      }
    } catch {
      setServerError("Unable to connect. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (tokenError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-xl shadow-md px-8 py-10 w-full max-w-md text-center">
          <h1 className="text-xl font-bold text-gray-900 mb-4">Invalid link</h1>
          <p className="text-sm text-gray-600 mb-6">{tokenError}</p>
          <a href="/forgot-password" className="text-sm text-indigo-600 hover:underline">
            Request a new reset link
          </a>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-xl shadow-md px-8 py-10 w-full max-w-md text-center">
          <h1 className="text-xl font-bold text-gray-900 mb-2">Password reset</h1>
          <p className="text-sm text-gray-600">
            Your password has been updated. Redirecting to sign in…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-xl shadow-md px-8 py-10 w-full max-w-md">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Set a new password
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Choose a strong password for your account.
        </p>

        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-md px-4 py-3 text-sm font-medium text-red-700 bg-red-50 border border-red-200"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          {/* New password */}
          <div className="mb-4">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              New password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                {...register("password")}
                className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-invalid={errors.password ? "true" : "false"}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <span aria-hidden="true">{showPassword ? "🙈" : "👁"}</span>
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
            )}
            <PasswordStrengthIndicator password={passwordValue} />
          </div>

          {/* Confirm password */}
          <div className="mb-6">
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Confirm new password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                {...register("confirmPassword")}
                className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                aria-invalid={errors.confirmPassword ? "true" : "false"}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              >
                <span aria-hidden="true">{showConfirm ? "🙈" : "👁"}</span>
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-600">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2 px-4 bg-indigo-600 text-white text-sm font-semibold rounded-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? "Saving…" : "Set new password"}
          </button>
        </form>
      </div>
    </div>
  );
}
