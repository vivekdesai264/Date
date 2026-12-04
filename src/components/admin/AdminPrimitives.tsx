"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Info,
  Keyboard,
  RotateCcw,
  X,
} from "lucide-react";
import type { AdminDensity } from "./adminStorage";

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function formatIstTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return `${d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })} IST`;
  } catch {
    return `${iso.slice(0, 16)} UTC`;
  }
}

export function AdminPageHeader({
  eyebrow,
  title,
  purpose,
  actions,
}: {
  eyebrow?: string;
  title: string;
  purpose: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--a-line)] pb-4">
      <div className="min-w-0 space-y-1">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--a-text-2)]">
            {eyebrow}
          </p>
        )}
        <h2 className="text-[20px] font-semibold tracking-tight text-[var(--a-ink)] sm:text-[24px]">
          {title}
        </h2>
        <p className="text-sm text-[var(--a-text-2)]">{purpose}</p>
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}

export interface AdminKpiItem {
  label: string;
  value: string | number;
  meta: string;
  highlight?: boolean;
  tone?: "default" | "positive" | "negative" | "warning";
}

export function AdminKpiStrip({ items }: { items: readonly AdminKpiItem[] }) {
  const visible = items.slice(0, 4);
  return (
    <div
      className={`grid grid-cols-1 divide-y divide-[var(--a-line)] overflow-hidden rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] sm:grid-cols-2 sm:divide-x sm:divide-y-0 ${
        visible.length <= 3 ? "lg:grid-cols-3" : "lg:grid-cols-4"
      }`}
    >
      {visible.map((item) => {
        const valueColor =
          item.tone === "negative"
            ? "text-[var(--a-neg)]"
            : item.tone === "positive"
              ? "text-[var(--a-pos)]"
              : item.tone === "warning"
                ? "text-[var(--a-warn)]"
                : "text-[var(--a-ink)]";
        return (
          <div
            key={item.label}
            className={`p-4 ${item.highlight ? "bg-[var(--a-tint)]" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[var(--a-text-2)]">
                {item.label}
              </p>
              {item.highlight && (
                <span className="h-2 w-5 rounded-full bg-[var(--a-aqua)]" />
              )}
            </div>
            <p
              className={`mt-1.5 text-[24px] font-semibold leading-tight tracking-tight tabular-nums ${valueColor}`}
            >
              {item.value}
            </p>
            <p className="mt-1 text-xs text-[var(--a-text-2)]">{item.meta}</p>
          </div>
        );
      })}
    </div>
  );
}

export interface AdminColumn<T> {
  key: string;
  header: string;
  sortValue?: (row: T) => string | number;
  alignRight?: boolean;
  render: (row: T) => React.ReactNode;
}

export function AdminTable<T>({
  columns,
  rows,
  rowKey,
  density = "comfortable",
  onToggleDensity,
  activeRowIndex,
  onRowClick,
  selectedKeys,
  onToggleSelect,
  onToggleSelectAll,
  bulkBar,
  emptyTitle = "No records match the current filters",
  emptyNextStep = "Clear active filters or switch city to inspect other queues.",
  emptyActionLabel,
  onEmptyAction,
  toolbarExtra,
}: {
  columns: readonly AdminColumn<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  density?: AdminDensity;
  onToggleDensity?: () => void;
  activeRowIndex?: number;
  onRowClick?: (row: T, index: number) => void;
  selectedKeys?: ReadonlySet<string>;
  onToggleSelect?: (key: string) => void;
  onToggleSelectAll?: () => void;
  bulkBar?: React.ReactNode;
  emptyTitle?: string;
  emptyNextStep?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  toolbarExtra?: React.ReactNode;
}) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return rows;
    const getter = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      if (av === bv) return 0;
      const cmp = av < bv ? -1 : 1;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [rows, columns, sortKey, sortDir]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const cellPad = density === "compact" ? "px-3 py-2 text-xs" : "px-4 py-3 text-sm";

  if (rows.length === 0) {
    return (
      <AdminEmptyState
        title={emptyTitle}
        description={emptyNextStep}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  const selectable = Boolean(selectedKeys && onToggleSelect);
  const allSelected =
    selectable &&
    rows.length > 0 &&
    rows.every((r) => selectedKeys?.has(rowKey(r)));

  return (
    <div className="space-y-2">
      {(onToggleDensity || toolbarExtra || (selectedKeys && selectedKeys.size > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {selectedKeys && selectedKeys.size > 0 && bulkBar}
            {toolbarExtra}
          </div>
          {onToggleDensity && (
            <button
              type="button"
              onClick={onToggleDensity}
              className="min-h-[36px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 text-xs font-medium text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
            >
              Density: {density === "compact" ? "Compact" : "Comfortable"}
            </button>
          )}
        </div>
      )}

      <div className="max-h-[540px] w-full overflow-auto rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)]">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 border-b border-[var(--a-line)] bg-[var(--a-tint)]">
            <tr>
              {selectable && (
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    aria-label="Select all visible rows"
                    checked={Boolean(allSelected)}
                    onChange={() => onToggleSelectAll?.()}
                    className="h-4 w-4 accent-[var(--a-ink)]"
                  />
                </th>
              )}
              {columns.map((col) => {
                const isSorted = sortKey === col.key;
                return (
                  <th
                    key={col.key}
                    className={`px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--a-text-2)] sm:px-4 ${
                      col.alignRight ? "text-right" : ""
                    }`}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-[var(--a-ink)]"
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3 w-3 text-[var(--a-ink)]" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-[var(--a-ink)]" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--a-line)]">
            {sortedRows.map((row, idx) => {
              const key = rowKey(row);
              const isHighlighted = activeRowIndex === idx;
              const isChecked = selectedKeys?.has(key) ?? false;
              return (
                <tr
                  key={key}
                  onClick={() => onRowClick?.(row, idx)}
                  className={`group transition-colors ${
                    onRowClick ? "cursor-pointer" : ""
                  } ${
                    isHighlighted
                      ? "bg-[var(--a-tint)]"
                      : isChecked
                        ? "bg-[var(--a-tint-2)]"
                        : "hover:bg-[var(--a-tint-2)]"
                  }`}
                >
                  {selectable && (
                    <td
                      className="px-3 py-2.5 align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        aria-label={`Select row ${key}`}
                        checked={isChecked}
                        onChange={() => onToggleSelect?.(key)}
                        className="h-4 w-4 accent-[var(--a-ink)]"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${cellPad} align-middle text-[var(--a-text)] tabular-nums ${
                        col.alignRight ? "text-right" : ""
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminDrawer({
  open,
  title,
  idLabel,
  statusLabel,
  timestampLabel,
  onClose,
  tabs,
  activeTab,
  onTabChange,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  idLabel: string;
  statusLabel?: string;
  timestampLabel?: string;
  onClose: () => void;
  tabs?: readonly { key: string; label: string }[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-[var(--a-scrim)]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col border-l border-[var(--a-line)] bg-[var(--a-surface)]"
      >
        {/* Header */}
        <div className="shrink-0 space-y-3 border-b border-[var(--a-line)] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-[var(--a-text-2)]">
                  {idLabel}
                </span>
                {statusLabel && (
                  <span className="rounded-[6px] bg-[var(--a-tint)] px-2 py-0.5 text-[11px] font-semibold text-[var(--a-ink)]">
                    {statusLabel}
                  </span>
                )}
              </div>
              <h2 className="mt-1 truncate text-lg font-semibold text-[var(--a-ink)]">
                {title}
              </h2>
              {timestampLabel && (
                <p className="mt-0.5 text-xs text-[var(--a-text-2)] tabular-nums">
                  {timestampLabel}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail drawer"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--a-line)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {tabs && tabs.length > 0 && onTabChange && (
            <div className="flex gap-1 border-t border-[var(--a-line)] pt-3">
              {tabs.map((t) => {
                const active = t.key === activeTab;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => onTabChange(t.key)}
                    className={`min-h-[36px] rounded-[8px] px-3 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-[var(--a-tint)] text-[var(--a-ink)] border border-[var(--a-aqua)]"
                        : "text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>

        {/* Sticky Action Footer */}
        {footer && (
          <div className="shrink-0 space-y-2 border-t border-[var(--a-line)] bg-[var(--a-canvas)] p-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminEmptyState({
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
    <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-8 text-center">
      <p className="text-base font-semibold text-[var(--a-ink)]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--a-text-2)]">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[var(--a-ink)] px-4 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function AdminSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading module data">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="h-14 animate-pulse rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint-2)]"
        />
      ))}
    </div>
  );
}

export function AdminErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--a-neg)] bg-[var(--a-neg-bg)] p-4 text-sm text-[var(--a-neg)]"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[var(--a-neg)] bg-[var(--a-surface)] px-3 text-xs font-semibold text-[var(--a-neg)]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Retry</span>
      </button>
    </div>
  );
}

export function AdminReadOnlyButton({
  label,
  reason = "Disabled in Super Admin read-only mode — use Switch role to act.",
}: {
  label: string;
  reason?: string;
}) {
  return (
    <button
      type="button"
      disabled
      title={reason}
      className="inline-flex min-h-[40px] cursor-not-allowed items-center gap-1.5 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 text-xs font-medium text-[var(--a-text-2)]"
    >
      <Info className="h-3.5 w-3.5" />
      <span>{label} (Read-only)</span>
    </button>
  );
}

export interface AdminToast {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

export function AdminToastStack({
  toasts,
  onDismiss,
}: {
  toasts: AdminToast[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--a-line)] bg-[var(--a-ink)] px-4 py-3 text-xs font-medium text-[var(--a-on-ink)]"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0 text-[var(--a-aqua)]" />
            <span>{t.message}</span>
          </span>
          <div className="flex shrink-0 items-center gap-2">
            {t.onUndo && (
              <button
                type="button"
                onClick={() => {
                  t.onUndo?.();
                  onDismiss(t.id);
                }}
                className="rounded bg-[var(--a-aqua)] px-2 py-1 text-[11px] font-bold text-[var(--a-ink)]"
              >
                {t.undoLabel ?? "Undo"}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss toast"
              onClick={() => onDismiss(t.id)}
              className="rounded p-1 hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminShortcutsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  const shortcuts = [
    ["Ctrl / Cmd + K", "Open role-scoped command search"],
    ["J / K", "Move down / up through active work queue"],
    ["A", "Approve / Reinstate highlighted item (opens reason modal)"],
    ["R", "Reject / Uphold highlighted item (opens reason modal)"],
    ["?", "Toggle this keyboard shortcuts reference"],
    ["Esc", "Close active drawer, modal, or command palette"],
  ] as const;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--a-scrim)] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5"
      >
        <div className="flex items-center justify-between border-b border-[var(--a-line)] pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-[var(--a-ink)]" />
            <h2 className="text-base font-semibold text-[var(--a-ink)]">
              Work-Queue Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="rounded p-1 text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="space-y-2 text-xs">
          {shortcuts.map(([key, desc]) => (
            <li
              key={key}
              className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 py-2"
            >
              <span className="text-[var(--a-text)]">{desc}</span>
              <kbd className="shrink-0 rounded border border-[var(--a-line)] bg-[var(--a-surface)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--a-ink)]">
                {key}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export interface AdminChartDatum {
  label: string;
  value: number;
}

export function AdminAreaChart({
  data,
  summary,
  height = 160,
}: {
  data: readonly AdminChartDatum[];
  summary: string;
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
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height + 22}`}
        role="img"
        aria-label={summary}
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
              stroke="var(--a-line)"
              strokeDasharray="2 3"
            />
          );
        })}
        <path d={areaPath} fill="var(--a-tint)" fillOpacity="0.9" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--a-aqua)"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="var(--a-ink)"
              stroke="var(--a-surface)"
              strokeWidth="1.5"
            />
            <text
              x={p.x}
              y={p.y - 8}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="var(--a-ink)"
            >
              {p.value.toLocaleString("en-IN")}
            </text>
            <text
              x={p.x}
              y={height + 12}
              textAnchor="middle"
              fontSize="10"
              fill="var(--a-text-2)"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <p className="text-xs text-[var(--a-text-2)]">{summary}</p>
    </div>
  );
}

export function AdminBarChart({
  data,
  summary,
  highlightLabel,
  height = 160,
}: {
  data: readonly AdminChartDatum[];
  summary: string;
  highlightLabel?: string;
  height?: number;
}) {
  if (data.length === 0) return null;
  const width = 440;
  const padX = 20;
  const padTop = 22;
  const innerH = height - padTop - 24;
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const slotW = (width - padX * 2) / data.length;
  const barW = Math.min(44, slotW * 0.56);

  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={summary}
        className="h-auto w-full"
      >
        {[0.33, 0.66, 1].map((t) => {
          const y = padTop + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="var(--a-line)"
              strokeDasharray="2 3"
            />
          );
        })}
        {data.map((d, i) => {
          const barH = Math.max(6, (d.value / maxVal) * innerH);
          const x = padX + i * slotW + (slotW - barW) / 2;
          const y = padTop + (innerH - barH);
          const highlighted = highlightLabel
            ? d.label === highlightLabel
            : i === 0;
          return (
            <g key={d.label}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                fill={highlighted ? "var(--a-aqua)" : "var(--a-tint)"}
                stroke="var(--a-line)"
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--a-ink)"
              >
                {d.value.toLocaleString("en-IN")}
              </text>
              <text
                x={x + barW / 2}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fill="var(--a-text-2)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="text-xs text-[var(--a-text-2)]">{summary}</p>
    </div>
  );
}

export function AdminDonutGauge({
  percent,
  label,
  summary,
}: {
  percent: number;
  label: string;
  summary: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 38;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;

  return (
    <div className="flex items-center gap-4">
      <svg
        width="96"
        height="96"
        viewBox="0 0 96 96"
        role="img"
        aria-label={`${label}: ${clamped}%`}
      >
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="var(--a-tint)"
          strokeWidth="10"
        />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="var(--a-aqua)"
          strokeWidth="10"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          transform="rotate(-90 48 48)"
        />
        <text
          x="48"
          y="53"
          textAnchor="middle"
          fontSize="15"
          fontWeight="600"
          fill="var(--a-ink)"
        >
          {clamped}%
        </text>
      </svg>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[var(--a-ink)]">{label}</p>
        <p className="mt-0.5 text-xs text-[var(--a-text-2)]">{summary}</p>
      </div>
    </div>
  );
}
