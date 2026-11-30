"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Date2Logo } from "@/components/auth/Date2Logo";
import {
  getActiveSessionUser,
  readLocalOnboarding,
  readLocalVerification,
} from "@/lib/local/localDataLayer";

export default function RootSplashPage() {
  const router = useRouter();
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const resolveDestination = async () => {
      const waitMin = new Promise<void>((resolve) => {
        timerId = setTimeout(resolve, 1800);
      });

      let destination = "/welcome";

      try {
        const user = getActiveSessionUser();
        if (user) {
          if (!user.emailVerified) {
            destination = `/verify-email?email=${encodeURIComponent(
              user.email
            )}`;
          } else {
            const ver = readLocalVerification(user.id);
            const onb = readLocalOnboarding(user.id);
            if (ver.status !== "verified") {
              destination = "/security-check/document-verification";
            } else if (!onb.completed) {
              destination = "/onboarding/personal-info";
            } else {
              destination = "/home";
            }
          }
        }
      } catch {
        destination = "/welcome";
      }

      await waitMin;
      if (!cancelled) {
        router.replace(destination);
      }
    };

    void resolveDestination();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    };
  }, [router]);

  return (
    <main className="min-h-dvh bg-white flex flex-col items-center justify-center px-6 py-12 font-sans text-[#1E1824]">
      <div
        className={`flex max-w-md flex-col items-center text-center transition-all duration-700 ease-out ${entered ? "scale-100 opacity-100" : "scale-95 opacity-0"
          }`}
      >
        <Date2Logo height={64} variant="gallery" />

        <p className="mt-4 text-[14px] sm:text-[15px] font-medium tracking-[0.01em] text-[#6E6570]">
          Date Smart • Connect Meaningfully
        </p>
      </div>
    </main>
  );
}
