"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Date2Logo } from "@/components/auth/Date2Logo";

export default function RootSplashPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/home");
  }, [router]);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FBFBFB] px-6 py-12 text-[#1C2134]">
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 h-1 w-8 rounded-full bg-[#2ED8C8]" />
        <Date2Logo height={32} />
        <p className="mt-2.5 text-sm text-[#505A78]">Opening your workspace...</p>
      </div>
    </main>
  );
}
