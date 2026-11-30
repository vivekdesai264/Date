import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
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
    ? `Choose something strong and make it yours for ${targetEmail}.`
    : "Choose something strong and make it yours.";

  return (
    <AuthLayout
      eyebrow="RESET PASSWORD"
      kicker="A FRESH START"
      title="A new password. A fresh start."
      subtitle={subtitle}
      backHref="/login"
      footer={
        <p>
          Need a fresh reset code?{" "}
          <Link
            href="/forgot-password"
            className="font-bold text-[#165CE0] transition-colors hover:underline"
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
    </AuthLayout>
  );
}
