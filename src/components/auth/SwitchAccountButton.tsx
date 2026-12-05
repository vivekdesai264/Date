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
      className="text-[13px] font-bold text-[#2A2230] transition-colors hover:text-[#1A5FD9] hover:underline"
    >
      Switch Account
    </button>
  );
}
