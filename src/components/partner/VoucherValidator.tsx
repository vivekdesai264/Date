"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, QrCode, XCircle } from "lucide-react";
import {
  readPartnerVenueProfile,
  readRecentRedemptions,
  redeemVoucherCode,
  type VoucherRedeemResult,
} from "@/services/partner";

export function VoucherValidator() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VoucherRedeemResult | null>(null);
  const [recent, setRecent] = useState<VoucherRedeemResult[]>([]);

  useEffect(() => {
    setRecent(readRecentRedemptions());
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const venue = readPartnerVenueProfile();
    const res = await redeemVoucherCode(code, venue.venueId);
    setResult(res);
    setRecent(readRecentRedemptions());
    setLoading(false);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
          Voucher Validator
        </h1>
        <p className="mt-1 text-sm font-normal text-slate-500">
          Verify diner voucher codes via{" "}
          <code className="font-mono text-xs text-[#165CE0]">
            POST /v1/venues/vouchers/redeem
          </code>{" "}
          to apply a 10% instant discount.
        </p>
      </header>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4"
      >
        <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <QrCode className="w-5 h-5 text-[#165CE0] shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-900">
                QR scan or manual code
              </p>
              <p className="text-xs text-slate-500">
                Validated server-side only.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCode("D2-CAFE-9482")}
            className="min-h-[38px] px-3 rounded-lg bg-[#EFEBF5] text-[#165CE0] text-xs font-medium cursor-pointer"
          >
            Fill sample code
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-slate-700">
            Voucher code
          </span>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. D2-CAFE-9482"
            className="w-full min-h-[52px] px-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 font-mono text-base font-medium tracking-wider text-slate-900 focus:outline-none focus:border-[#165CE0]"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[50px] rounded-xl bg-[#165CE0] text-white text-sm font-medium hover:bg-[#124EC2] transition-colors cursor-pointer disabled:opacity-60"
        >
          {loading ? "Verifying..." : "Redeem voucher"}
        </button>
      </form>

      {result && (
        <div
          className={`rounded-xl border p-5 space-y-2 ${result.ok
            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
            : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
        >
          <div className="flex items-center gap-2.5">
            {result.ok ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 shrink-0" />
            )}
            <h2 className="text-base font-medium">
              {result.ok
                ? `${result.discountPercent ?? 10}% instant discount applied`
                : "Voucher redemption failed"}
            </h2>
          </div>

          {result.ok ? (
            <div className="text-sm text-slate-700 space-y-0.5 pl-7">
              <p>
                Code: <span className="font-mono font-medium">{result.code}</span>
              </p>
              <p>Booking: {result.bookingRef}</p>
              <p>Venue: {result.venueName}</p>
              <p className="text-xs text-slate-500">
                Redeemed at {result.redeemedAt}
              </p>
            </div>
          ) : (
            <p className="text-sm pl-7">{result.errorMessage}</p>
          )}
        </div>
      )}

      {recent.length > 0 && (
        <section className="rounded-xl bg-white border border-slate-200/80 p-5 space-y-3">
          <h2 className="text-sm font-medium text-slate-900">
            Recent redemptions
          </h2>
          <div className="divide-y divide-slate-200/70">
            {recent.map((item, idx) => (
              <div
                key={`${item.code}-${idx}`}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <span className="font-mono font-medium text-slate-900">
                    {item.code}
                  </span>
                  <span className="ml-2 text-xs text-slate-500">
                    {item.bookingRef}
                  </span>
                </div>
                <span className="text-xs text-emerald-700 font-medium">
                  -{item.discountPercent ?? 10}% · {item.redeemedAt}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
