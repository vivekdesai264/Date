"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { authService } from "@/services/auth/authService";

export function SwitchAccountButton() {
  const router = useRouter();

  const handleSwitchAccount = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore logout failure in mock transition
    }
    router.push("/login");
  };

  return (
    <button
      type="button"
      onClick={() => void handleSwitchAccount()}
      className="text-[13px] font-bold text-[var(--ink)] transition-colors hover:text-[var(--blue)] hover:underline"
    >
      Switch Account
    </button>
  );
}
