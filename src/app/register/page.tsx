import type { Metadata } from "next";
import Link from "next/link";
import { AuthBannerLayout } from "@/components/auth/AuthBannerLayout";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Sign Up",
  description: "Begin your verified, affirming journey on Date².",
};

export default function RegisterPage() {
  return (
    <AuthBannerLayout
      eyebrow="WELCOME TO DATE²"
      title="Sign up"
      subtitle="A little about you to get started."
      footer={
        <p>
          Already a user?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80"
          >
            Log in
          </Link>
        </p>
      }
    >
      <RegisterForm />
    </AuthBannerLayout>
  );
}
