import type { Metadata } from "next";
import Link from "next/link";
import { Lock } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Request a 6-digit password reset code for your Date² account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      eyebrow="ACCOUNT RECOVERY"
      kicker="LET'S GET YOU BACK"
      title="Forgot your password?"
      subtitle="Reset Password"
      description="It happens. Enter your email and we'll send a six-digit verification code."
      backHref="/login"
      hideCenteredLogo
      headerBadge={
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#E6EFF5] text-[#1A5FD9]">
          <Lock className="h-5 w-5" />
        </div>
      }
      footer={
        <p>
          <Link
            href="/login"
            className="font-semibold text-[#1A5FD9] transition-colors hover:underline"
          >
            Remember it now? Log In
          </Link>
        </p>
      }
    >
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
