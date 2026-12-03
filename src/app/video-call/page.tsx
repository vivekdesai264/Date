import React, { Suspense } from "react";
import type { Metadata } from "next";
import { VideoCallViewV2 } from "@/components/v2/VideoCallViewV2";

export const metadata: Metadata = {
  title: "Video Call",
  description: "Mutual consent video calls and safety reporting on Date².",
};

export default function VideoCallPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--white)] text-sm font-semibold text-[var(--muted)]">
          Loading video call...
        </div>
      }
    >
      <VideoCallViewV2 />
    </Suspense>
  );
}
