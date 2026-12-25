import type { Metadata } from "next";
import Link from "next/link";
import { AUTH_CONFIG } from "@/services/auth/endpoints";
import { AuthBannerLayout } from "@/components/auth/AuthBannerLayout";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Request a 6-digit password reset code for your Date² account.",
};

export default function ForgotPasswordPage() {
  const isMockDev =
    AUTH_CONFIG.mode === "mock" && process.env.NODE_ENV !== "production";

  const subtitle = isMockDev
    ? "Enter your registered email address to request a 6-digit password reset code (Demo Mode — no real email is sent)."
    : "Enter your registered email address to request a 6-digit password reset code.";

  return (
    <AuthBannerLayout
      eyebrow="ACCOUNT ACCESS"
      title="Reset password"
      subtitle={subtitle}
      footer={
        <p>
          Remember password?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80"
          >
            Log in
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthBannerLayout>
  );
}
