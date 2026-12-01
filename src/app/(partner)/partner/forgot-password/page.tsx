"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import api from "@/lib/api";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});

type FormValues = z.infer<typeof schema>;

export default function PartnerForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setNetworkError(false);
    setIsSubmitting(true);
    try {
      // Best-effort — always show neutral success regardless of response
      await api.post("/v1/venues/auth/forgot-password", { email: values.email });
    } catch (err: unknown) {
      // Network/5xx → show retry; 4xx responses still show success (security)
      const status = (err as { status?: number })?.status;
      if (!status || status >= 500) {
        setNetworkError(true);
        setIsSubmitting(false);
        return;
      }
    }
    setSubmitted(true);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-white to-pink-50 flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-rose-100 mb-4"
            aria-hidden="true"
          >
            <span className="text-2xl">📧</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900">Forgot your password?</h1>
          <p className="mt-1 text-sm text-gray-500">
            We&apos;ll send a reset link if an account exists.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {submitted ? (
            <div className="text-center py-2">
              <div
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-4"
                aria-hidden="true"
              >
                <span className="text-2xl">✅</span>
              </div>
              <p className="text-sm text-gray-700 font-medium">Check your inbox</p>
              <p className="mt-1 text-sm text-gray-500">
                If an account exists for that email, a password reset link has been sent.
              </p>
              <Link
                href="/partner/login"
                className="mt-5 inline-block py-2.5 px-6 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-colors"
              >
                Back to Sign in
              </Link>
            </div>
          ) : (
            <>
              {/* Error banner */}
              <div aria-live="polite" aria-atomic="true">
                {networkError && (
                  <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 flex items-start gap-2 text-sm text-amber-800">
                    <span aria-hidden="true">⚠️</span>
                    <span>
                      Network error. Please check your connection and try again.
                    </span>
                  </div>
                )}
              </div>

              <form onSubmit={handleSubmit(onSubmit)} noValidate>
                <div className="mb-5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-sm font-medium text-gray-700 mb-1"
                  >
                    Email address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    {...register("email")}
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-transparent"
                    aria-invalid={errors.email ? "true" : "false"}
                    aria-describedby={errors.email ? "forgot-email-error" : undefined}
                  />
                  {errors.email && (
                    <p id="forgot-email-error" className="mt-1 text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-rose-600 text-white text-sm font-semibold rounded-xl hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSubmitting ? "Sending…" : "Send reset link"}
                </button>
              </form>

              <div className="mt-4 text-center">
                <Link
                  href="/partner/login"
                  className="text-xs text-gray-400 hover:text-gray-600 underline"
                >
                  Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
