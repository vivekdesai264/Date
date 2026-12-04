"use client";

import React from "react";
import { Check, CheckCircle2, Sparkles, X } from "lucide-react";

export function PartnerBrandMark({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/date2-script-logo.png"
        alt="date²"
        style={{ height: compact ? 22 : 26 }}
        className="w-auto select-none object-contain"
      />
      <span className="rounded-full bg-[var(--pt-magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--pt-white)]">
        Partners
      </span>
    </span>
  );
}

export function PartnerSegmentedProgress({
  currentStep,
  totalSteps = 4,
  stepLabel,
}: {
  currentStep: number;
  totalSteps?: number;
  stepLabel: string;
}) {
  const paddedCurrent = String(currentStep).padStart(2, "0");
  const paddedTotal = String(totalSteps).padStart(2, "0");

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="uppercase tracking-[0.08em] text-[var(--pt-muted)]">
          {stepLabel}
        </span>
        <span className="font-mono font-bold text-[var(--pt-blue)]">
          {paddedCurrent} / {paddedTotal}
        </span>
      </div>
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: totalSteps }, (_, idx) => {
          const stepNum = idx + 1;
          const filled = stepNum <= currentStep;
          return (
            <div
              key={stepNum}
              className={`h-1.5 rounded-full transition-colors ${
                filled ? "bg-[var(--pt-blue)]" : "bg-[var(--pt-line)]"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}

export function PartnerChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
        selected
          ? "border-[var(--pt-ink)] bg-[var(--pt-lime-soft)] text-[var(--pt-ink)]"
          : "border-[var(--pt-line)] bg-[var(--pt-sage)] text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
      }`}
    >
      {selected && <Check className="h-3.5 w-3.5 text-[var(--pt-ink)]" />}
      <span>{label}</span>
    </button>
  );
}

export function PartnerKpiCard({
  label,
  value,
  sublabel,
  highlight = false,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-[20px] border p-4 sm:p-5 ${
        highlight
          ? "border-[var(--pt-ink)] bg-[var(--pt-lime)] text-[var(--pt-ink)]"
          : "border-[var(--pt-line)] bg-[var(--pt-white)] text-[var(--pt-ink)]"
      }`}
    >
      <p
        className={`text-[11px] font-semibold uppercase tracking-[0.08em] ${
          highlight ? "text-[var(--pt-ink)]" : "text-[var(--pt-muted)]"
        }`}
      >
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-[var(--pt-ink)] tabular-nums">
        {value}
      </p>
      {sublabel && (
        <p
          className={`mt-1 text-xs ${
            highlight ? "text-[var(--pt-ink)]/85" : "text-[var(--pt-muted)]"
          }`}
        >
          {sublabel}
        </p>
      )}
    </div>
  );
}

export interface PartnerTableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
}

export function PartnerDataTable<T>({
  columns,
  rows,
  rowKey,
  emptyTitle = "No records match the active filter",
  emptyDescription = "Try switching the selected month or city filter.",
}: {
  columns: readonly PartnerTableColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (rows.length === 0) {
    return <PartnerEmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="w-full overflow-x-auto rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--pt-line)] bg-[var(--pt-sage)]">
            {columns.map((col) => (
              <th
                key={col.key}
                className="px-4 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pt-muted)]"
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--pt-line)]">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              className="transition-colors hover:bg-[var(--pt-sage)]/55"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className="px-4 py-3 align-middle text-[var(--pt-ink)] tabular-nums"
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PartnerEmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[20px] border border-dashed border-[var(--pt-line)] bg-[var(--pt-sage)]/60 p-8 text-center">
      <p className="text-base font-semibold text-[var(--pt-ink)]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-[var(--pt-muted)]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[var(--pt-lime)] px-5 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function PartnerSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-16 animate-pulse rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-sage)]"
        />
      ))}
    </div>
  );
}

export interface PartnerToast {
  id: string;
  message: string;
}

export function PartnerToastStack({
  toasts,
  onDismiss,
}: {
  toasts: PartnerToast[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 right-4 z-50 flex max-w-sm flex-col gap-2 lg:bottom-6"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between gap-3 rounded-[14px] border border-[var(--pt-ink)] bg-[var(--pt-lime)] px-4 py-3 text-xs font-semibold text-[var(--pt-ink)]"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pt-ink)]" />
            <span>{t.message}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => onDismiss(t.id)}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-[var(--pt-white)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export interface PartnerChartPoint {
  label: string;
  value: number;
}

export function PartnerAreaChart({
  data,
  height = 170,
}: {
  data: readonly PartnerChartPoint[];
  height?: number;
}) {
  if (data.length === 0) return null;
  const width = 440;
  const padX = 28;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * innerW;
    const y = padY + innerH - (d.value / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padY + innerH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height + 22}`}
      role="img"
      aria-label="Monthly footfall trend chart"
      className="h-auto w-full"
    >
      {[0.25, 0.5, 0.75, 1].map((t) => {
        const y = padY + innerH * (1 - t);
        return (
          <line
            key={t}
            x1={padX}
            y1={y}
            x2={width - padX}
            y2={y}
            stroke="var(--pt-line)"
            strokeDasharray="3 3"
          />
        );
      })}
      <path d={areaPath} fill="var(--pt-lime-soft)" fillOpacity="0.9" />
      <path
        d={linePath}
        fill="none"
        stroke="var(--pt-blue)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((p) => (
        <g key={p.label}>
          <circle
            cx={p.x}
            cy={p.y}
            r="4.5"
            fill="var(--pt-ink)"
            stroke="var(--pt-white)"
            strokeWidth="2"
          />
          <text
            x={p.x}
            y={p.y - 9}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="var(--pt-ink)"
          >
            {p.value}
          </text>
          <text
            x={p.x}
            y={height + 12}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="var(--pt-muted)"
          >
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

export function PartnerBarChart({
  data,
  height = 165,
}: {
  data: readonly PartnerChartPoint[];
  height?: number;
}) {
  if (data.length === 0) return null;
  const width = 440;
  const padX = 20;
  const padTop = 22;
  const innerH = height - padTop - 26;
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const slotW = (width - padX * 2) / data.length;
  const barW = Math.min(48, slotW * 0.56);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Partner revenue breakdown chart"
      className="h-auto w-full"
    >
      {data.map((d, i) => {
        const barH = Math.max(8, (d.value / maxVal) * innerH);
        const x = padX + i * slotW + (slotW - barW) / 2;
        const y = padTop + (innerH - barH);
        const isLast = i === data.length - 1;
        return (
          <g key={d.label}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={barH}
              rx="8"
              fill={isLast ? "var(--pt-lime)" : "var(--pt-sage)"}
              stroke="var(--pt-ink)"
              strokeWidth="1.2"
            />
            <text
              x={x + barW / 2}
              y={y - 6}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="var(--pt-ink)"
            >
              ₹{d.value}k
            </text>
            <text
              x={x + barW / 2}
              y={height - 6}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--pt-muted)"
            >
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function PartnerDonutGauge({
  percent,
  label,
}: {
  percent: number;
  label: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;

  return (
    <div className="flex items-center gap-4">
      <svg
        width="108"
        height="108"
        viewBox="0 0 108 108"
        role="img"
        aria-label={`${label}: ${clamped}%`}
      >
        <circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          stroke="var(--pt-sage)"
          strokeWidth="12"
        />
        <circle
          cx="54"
          cy="54"
          r={r}
          fill="none"
          stroke="var(--pt-magenta)"
          strokeWidth="12"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          transform="rotate(-90 54 54)"
        />
        <text
          x="54"
          y="59"
          textAnchor="middle"
          fontSize="17"
          fontWeight="700"
          fill="var(--pt-ink)"
        >
          {clamped}%
        </text>
      </svg>
      <div>
        <p className="text-sm font-bold text-[var(--pt-ink)]">{label}</p>
        <p className="text-xs text-[var(--pt-muted)]">Couples returning &lt;45d</p>
      </div>
    </div>
  );
}

export function PartnerVoucherSuccessModal({
  open,
  code,
  venueName,
  bookingRef,
  billAmountInr,
  discountAmountInr,
  finalPayableInr,
  onDone,
  onRedeemAnother,
}: {
  open: boolean;
  code?: string;
  venueName?: string;
  bookingRef?: string;
  billAmountInr?: number | null;
  discountAmountInr?: number | null;
  finalPayableInr?: number | null;
  onDone: () => void;
  onRedeemAnother: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voucher redeemed successfully"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--pt-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md space-y-5 rounded-[24px] border border-[var(--pt-ink)] bg-[var(--pt-white)] p-6">
        <div className="relative flex flex-col items-center justify-center rounded-[20px] border border-[var(--pt-ink)] bg-[var(--pt-lime)] px-6 py-8 text-center">
          <Sparkles
            aria-hidden="true"
            className="absolute left-5 top-5 h-5 w-5 text-[var(--pt-ink)]"
          />
          <Sparkles
            aria-hidden="true"
            className="absolute bottom-5 right-5 h-5 w-5 text-[var(--pt-ink)]"
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[var(--pt-ink)] bg-[var(--pt-white)]">
            <Check className="h-8 w-8 stroke-[2.7] text-[var(--pt-ink)]" />
          </div>
          <p className="mt-4 rounded-full bg-[var(--pt-magenta)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)]">
            VOUCHER VALIDATED
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--pt-ink)]">
            10% discount applied!
          </h2>
          <p className="mt-1 font-mono text-xs font-semibold text-[var(--pt-ink)]">
            {code} · {bookingRef}
          </p>
        </div>

        <div className="rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-4 text-sm">
          <p className="font-semibold text-[var(--pt-ink)]">{venueName}</p>
          {finalPayableInr !== null && finalPayableInr !== undefined ? (
            <div className="mt-2 space-y-1 text-xs text-[var(--pt-muted)]">
              <div className="flex justify-between">
                <span>Original bill</span>
                <span className="font-semibold text-[var(--pt-ink)]">
                  ₹{billAmountInr?.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Date² instant 10% off</span>
                <span className="font-bold text-[var(--pt-success)]">
                  −₹{discountAmountInr?.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--pt-line)] pt-1.5 text-sm font-bold text-[var(--pt-ink)]">
                <span>Final Payable</span>
                <span>₹{finalPayableInr.toLocaleString("en-IN")}</span>
              </div>
            </div>
          ) : (
            <p className="mt-1 text-xs text-[var(--pt-muted)]">
              10% instant check-in discount verified on server for this booking.
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRedeemAnother}
            className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--pt-lime)] px-5 text-sm font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
          >
            Redeem another
          </button>
          <button
            type="button"
            onClick={onDone}
            className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-5 text-sm font-semibold text-[var(--pt-ink)] hover:bg-[var(--pt-sage)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function PartnerConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--pt-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-6">
        <div className="rounded-[16px] bg-[var(--pt-lime-soft)] p-4">
          <h3 className="text-lg font-bold text-[var(--pt-ink)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--pt-muted)]">{body}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-4 text-sm font-semibold text-[var(--pt-ink)] hover:bg-[var(--pt-sage)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-[12px] bg-[var(--pt-lime)] px-4 text-sm font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
