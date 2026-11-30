"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  getActiveSessionUser,
  readLocalOnboarding,
  readLocalVerification,
} from "@/lib/local/localDataLayer";

export type ClientGuardRequirement =
  | "none"
  | "verification"
  | "onboarding"
  | "app";

interface ClientRouteGuardProps {
  requirement?: ClientGuardRequirement;
  children: React.ReactNode;
}

export function ClientRouteGuard({
  requirement = "app",
  children,
}: ClientRouteGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(requirement === "none");

  useEffect(() => {
    if (requirement === "none") {
      setAllowed(true);
      return;
    }

    const user = getActiveSessionUser();
    if (!user) {
      setAllowed(false);
      if (pathname !== "/login") {
        router.replace("/login");
      }
      return;
    }

    if (!user.emailVerified) {
      setAllowed(false);
      const target = user.email
        ? `/verify-email?email=${encodeURIComponent(user.email)}`
        : "/verify-email";
      if (pathname !== "/verify-email") {
        router.replace(target);
      }
      return;
    }

    if (requirement === "verification") {
      setAllowed(true);
      return;
    }

    const verification = readLocalVerification(user.id);
    if (verification.status !== "verified") {
      setAllowed(false);
      if (
        pathname !== "/security-check/document-verification" &&
        pathname !== "/v2/verification"
      ) {
        router.replace("/security-check/document-verification");
      }
      return;
    }

    if (requirement === "onboarding") {
      setAllowed(true);
      return;
    }

    const onboarding = readLocalOnboarding(user.id);
    if (!onboarding.completed) {
      setAllowed(false);
      if (!onboarding.step1Complete) {
        if (pathname !== "/onboarding/personal-info") {
          router.replace("/onboarding/personal-info");
        }
      } else if (!onboarding.step2Complete) {
        if (pathname !== "/onboarding/photos") {
          router.replace("/onboarding/photos");
        }
      } else if (pathname !== "/onboarding/complete") {
        router.replace("/onboarding/complete");
      }
      return;
    }

    setAllowed(true);
  }, [pathname, requirement, router]);

  if (!allowed) {
    return (
      <div
        style={{
          backgroundColor: "var(--paper)",
          color: "var(--slate)",
          fontFamily: "var(--font-v2)",
        }}
        className="v2-shell-min-h flex w-full items-center justify-center px-6 text-[0.9375rem]"
      >
        Checking your session…
      </div>
    );
  }

  return <>{children}</>;
}
