import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create Your Account",
  description: "Begin your verified, affirming journey on Date².",
};

export default function RegisterPage() {
  return (
    <AuthLayout
      eyebrow="GETTING STARTED"
      kicker="YOUR NEXT CHAPTER"
      title="Make room for something real."
      subtitle="Create Your Account"
      backHref="/welcome"
      footer={
        <div className="space-y-2">
          <p>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-bold text-[#1A5FD9] transition-colors hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      }
    >
      <RegisterForm />
    </AuthLayout>
  );
}
