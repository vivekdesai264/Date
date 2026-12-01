"use client";

import React, { useEffect, useState } from "react";
import {
  authService,
  type AuthUser,
} from "@/services/auth/authService";
import { purgeStaleDemoSeed } from "@/lib/storage/date2Storage";

export type OnboardingStageRequirement =
  | "security-check"
  | "personal-info"
  | "completed";

interface OnboardingGuardProps {
  requiredStage: OnboardingStageRequirement;
  children:
    | React.ReactNode
    | ((context: { user?: AuthUser }) => React.ReactNode);
}

const FRONTEND_DEMO_USER: AuthUser = {
  id: "demo-user",
  username: "sam",
  email: "sam@date2.app",
  emailVerified: true,
};

/**
 * Frontend-first route wrapper: hydrates real session user when present and
 * auto-authorizes with a seeded local demo user when running offline/without a backend
 * so every Date2 screen can be explored directly without login/OTP/webcam blockers.
 */
export function OnboardingGuard({
  children,
}: OnboardingGuardProps) {
  const [sessionUser, setSessionUser] = useState<AuthUser>(FRONTEND_DEMO_USER);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function hydrateUser() {
      try {
        purgeStaleDemoSeed();
        const session = await authService.getSession(controller.signal);
        if (!active) return;
        if (session.authenticated && session.user) {
          setSessionUser(session.user);
        }
      } catch {
        // Ignore in frontend-only mode; demo user fallback remains active
      }
    }

    void hydrateUser();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <>{typeof children === "function" ? children({ user: sessionUser }) : children}</>
  );
}
