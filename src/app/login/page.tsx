import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Log In",
  description: "Log in with your username or registered email on Date².",
};

interface LoginPageProps {
  searchParams: Promise<{
    verified?: string;
    signup?: string;
    email?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const verifiedNotice = params.verified === "1";
  const postSignupNotice = params.signup === "1";
  const prefilledEmail = typeof params.email === "string" ? params.email : "";

  return (
    <AuthLayout
      title="Log in"
      subtitle="Good to see you again."
      backHref="/welcome"
      footer={
        <p>
          New to date²?{" "}
          <Link
            href="/register"
            className="font-bold text-[var(--blue)] transition-colors hover:underline"
          >
            Sign up
          </Link>
        </p>
      }
    >
      <LoginForm
        verifiedNotice={verifiedNotice}
        postSignupNotice={postSignupNotice}
        prefilledIdentifier={prefilledEmail}
      />
    </AuthLayout>
  );
}
