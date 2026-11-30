import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { SwitchAccountButton } from "@/components/auth/SwitchAccountButton";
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

  return (
    <AuthLayout
      hideCenteredLogo
      topRightAction={!createdNotice && mode !== "reset" ? <SwitchAccountButton /> : <SwitchAccountButton />}
      headerBadge={
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#E6EFF5] text-[#1A5FD9]">
          <Mail className="h-5 w-5" />
        </div>
      }
      kicker="ONE QUICK CHECK"
      title="Verify Your Email"
      subtitle=""
      description="Check your inbox. Enter the six-digit code sent to"
      backHref={mode === "reset" ? "/forgot-password" : "/register"}
      footer={
        mode === "reset" ? (
          <p>
            Remember it now?{" "}
            <Link
              href="/login"
              className="font-bold text-[#1A5FD9] transition-colors hover:underline"
            >
              Log in
            </Link>
          </p>
        ) : undefined
      }
    >
      <VerifyEmailForm
        initialEmail={initialEmail}
        mode={mode}
        createdNotice={createdNotice}
      />
    </AuthLayout>
  );
}
