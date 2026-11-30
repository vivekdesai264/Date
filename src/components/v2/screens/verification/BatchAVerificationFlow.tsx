"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import {
  getActiveSessionUser,
  readLocalVerification,
  writeLocalVerification,
  type LocalScanAsset,
  type LocalVerificationStep,
} from "@/lib/local/localDataLayer";
import { InReviewScreen } from "./InReviewScreen";
import { RetakeIdScreen } from "./RetakeIdScreen";
import { ReviewScansScreen } from "./ReviewScansScreen";
import { ScanBackScreen } from "./ScanBackScreen";
import { ScanFrontScreen } from "./ScanFrontScreen";
import { VerifiedScreen } from "./VerifiedScreen";

export type VerificationScreenId = LocalVerificationStep;

const VALID_SCREENS: VerificationScreenId[] = [
  "scan-front",
  "scan-back",
  "review-scans",
  "in-review",
  "retake-id",
  "verified",
];

export function BatchAVerificationFlow() {
  const router = useRouter();
  const [screen, setScreen] = useState<VerificationScreenId>("scan-front");
  const [frontScan, setFrontScan] = useState<LocalScanAsset | null>(null);
  const [backScan, setBackScan] = useState<LocalScanAsset | null>(null);
  const [simulateGlare, setSimulateGlare] = useState(false);

  // Hydrate persisted step & scans on client mount
  useEffect(() => {
    const user = getActiveSessionUser();
    const saved = readLocalVerification(user?.id);
    const params = new URLSearchParams(window.location.search);
    const screenParam = params.get("screen");
    const glareFlag = params.get("simulate") === "glare";
    setSimulateGlare(glareFlag);

    if (saved.frontScan) setFrontScan(saved.frontScan);
    if (saved.backScan) setBackScan(saved.backScan);

    if (
      screenParam &&
      VALID_SCREENS.includes(screenParam as VerificationScreenId)
    ) {
      setScreen(screenParam as VerificationScreenId);
    } else {
      setScreen(saved.step);
    }
  }, []);

  const persistStep = (
    nextStep: VerificationScreenId,
    nextFront: LocalScanAsset | null = frontScan,
    nextBack: LocalScanAsset | null = backScan
  ) => {
    const user = getActiveSessionUser();
    const status =
      nextStep === "verified"
        ? "verified"
        : nextStep === "in-review"
          ? "in_review"
          : nextStep === "retake-id"
            ? "retake"
            : "unverified";

    writeLocalVerification(
      {
        version: 1,
        userId: user?.id ?? "guest",
        step: nextStep,
        status,
        frontScan: nextFront,
        backScan: nextBack,
        updatedAt: new Date().toISOString(),
      },
      user?.id
    );
    setScreen(nextStep);
  };

  // Simulated 1.5s review progress -> verified (or retake-id if ?simulate=glare)
  useEffect(() => {
    if (screen !== "in-review") return;
    const timer = window.setTimeout(() => {
      if (simulateGlare) {
        persistStep("retake-id");
      } else {
        persistStep("verified");
      }
    }, 1500);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, simulateGlare]);

  const isDark = screen === "scan-front" || screen === "scan-back";

  return (
    <FlowShellV2 dark={isDark} guard="verification">
      {screen === "scan-front" && (
        <ScanFrontScreen
          onCaptureFront={(asset) => {
            setFrontScan(asset);
            persistStep("scan-back", asset, backScan);
          }}
          onBack={() => router.push("/welcome")}
        />
      )}

      {screen === "scan-back" && (
        <ScanBackScreen
          onCaptureBack={(asset) => {
            setBackScan(asset);
            persistStep("review-scans", frontScan, asset);
          }}
          onRetakeFront={() => persistStep("scan-front")}
        />
      )}

      {screen === "review-scans" && (
        <ReviewScansScreen
          frontScan={frontScan}
          backScan={backScan}
          onRetakeFront={() => persistStep("scan-front")}
          onRetakeBack={() => persistStep("scan-back")}
          onSubmit={() => persistStep("in-review")}
        />
      )}

      {screen === "in-review" && (
        <InReviewScreen
          onCheckStatus={() =>
            persistStep(simulateGlare ? "retake-id" : "verified")
          }
          onSimulateGlare={() => persistStep("retake-id")}
          onBack={() => persistStep("review-scans")}
        />
      )}

      {screen === "retake-id" && (
        <RetakeIdScreen
          onRetakeBack={() => persistStep("scan-back")}
          onBack={() => persistStep("review-scans")}
        />
      )}

      {screen === "verified" && (
        <VerifiedScreen
          onContinue={() => router.push("/onboarding/personal-info")}
          onBack={() => persistStep("review-scans")}
        />
      )}
    </FlowShellV2>
  );
}
