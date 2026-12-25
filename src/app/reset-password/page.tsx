import type { Metadata } from "next";
import Link from "next/link";
import { AuthBannerLayout } from "@/components/auth/AuthBannerLayout";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Set New Password",
  description: "Create a strong, unique password for your Date² account.",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{
    token?: string;
    email?: string;
  }>;
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const initialToken = typeof params.token === "string" ? params.token : "";
  const targetEmail = typeof params.email === "string" ? params.email : "";

  const subtitle = targetEmail
    ? `Create a strong, unique password for ${targetEmail}.`
    : "Create a strong, unique password for your Date² account.";

  return (
    <AuthBannerLayout
      eyebrow="ACCOUNT ACCESS"
      title="Set new password"
      subtitle={subtitle}
      footer={
        <p>
          Need a fresh reset code?{" "}
          <Link
            href="/forgot-password"
            className="font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80"
          >
            Request verification code
          </Link>
        </p>
      }
    >
      <ResetPasswordForm
        initialToken={initialToken}
        targetEmail={targetEmail}
      />
    </AuthBannerLayout>
  );
}
