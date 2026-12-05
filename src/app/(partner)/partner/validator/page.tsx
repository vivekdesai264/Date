"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function ValidatorPage() {
  return (
    <ModulePlaceholder
      moduleName="M5: Front-of-House Voucher Validator"
      stageName="Coming in Stage 6"
      weeks="Weeks 12–14"
      description="Mobile-responsive voucher scanner for cafe staff: scan QR code via camera or enter cryptographic alphanumeric code to apply 10% instant discount."
      features={[
        "HTML5 Camera stream QR code scanner with autofocus & low-light support",
        "Manual 8-character cryptographic voucher code entry",
        "Idempotent redemption API (POST /v1/venues/vouchers/redeem) tolerating flaky cafe Wi-Fi",
        "Clear full-screen verification states: Valid (10% Discount), Expired, Already Used, Invalid",
        "High-contrast mobile layout optimized for fast-paced service shifts",
      ]}
      backLink="/partner"
      backText="Return to Partner Dashboard"
    />
  );
}
