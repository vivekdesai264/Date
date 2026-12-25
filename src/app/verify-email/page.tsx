import type { Metadata } from "next";
import Link from "next/link";
import { AuthBannerLayout } from "@/components/auth/AuthBannerLayout";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Verify Your Email",
  description: "Enter the 6-digit verification code for your Date² account.",
};

interface VerifyEmailPageProps {
  searchParams: Promise<{
    email?: string;
    mode?: string;
    created?: string;
  }>;
}

export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const params = await searchParams;
  const initialEmail = typeof params.email === "string" ? params.email : "";
  const mode = params.mode === "reset" ? "reset" : "verify";
  const createdNotice = params.created === "1";

  const title = mode === "reset" ? "Verify reset code" : "Verify your email";
  const subtitle = initialEmail
    ? `Enter the 6-digit verification code sent to ${initialEmail}.`
    : "Enter the 6-digit verification code sent to your inbox.";

  return (
    <AuthBannerLayout
      eyebrow="ACCOUNT ACCESS"
      title={title}
      subtitle={subtitle}
      footer={
        mode === "reset" ? (
          <p>
            Remember password?{" "}
            <Link
              href="/login"
              className="font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80"
            >
              Log in
            </Link>
          </p>
        ) : (
          <p>
            Need to start fresh?{" "}
            <Link
              href="/register"
              className="font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80"
            >
              Back to Sign up
            </Link>
          </p>
        )
      }
    >
      <VerifyEmailForm
        initialEmail={initialEmail}
        mode={mode}
        createdNotice={createdNotice}
      />
    </AuthBannerLayout>
  );
}
