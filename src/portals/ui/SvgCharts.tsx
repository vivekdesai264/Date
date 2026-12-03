"use client";

import React from "react";

export interface ChartDatum {
  label: string;
  value: number;
}

export function AreaLineChart({
  data,
  strokeColor = "var(--blue)",
  fillColor = "var(--lime-soft)",
  height = 160,
}: {
  data: readonly ChartDatum[];
  strokeColor?: string;
  fillColor?: string;
  height?: number;
}) {
  if (data.length === 0) return null;
  const width = 420;
  const padX = 24;
  const padY = 20;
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
    <div className="w-full overflow-x-hidden">
      <svg
        viewBox={`0 0 ${width} ${height + 20}`}
        role="img"
        aria-label="Trend area chart"
        className="w-full h-auto"
      >
        <path d={areaPath} fill={fillColor} fillOpacity="0.8" />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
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
              fill="var(--ink)"
              stroke="var(--white)"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={height + 10}
              textAnchor="middle"
              fontSize="11"
              fill="var(--muted)"
              fontWeight="600"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function BarChart({
  data,
  barColor = "var(--lime)",
  height = 150,
}: {
  data: readonly ChartDatum[];
  barColor?: string;
  height?: number;
}) {
  if (data.length === 0) return null;
  const width = 420;
  const padX = 16;
  const padTop = 16;
  const innerH = height - padTop - 24;
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const slotW = (width - padX * 2) / data.length;
  const barW = Math.min(44, slotW * 0.62);

  return (
    <div className="w-full overflow-x-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Bar chart"
        className="w-full h-auto"
      >
        {data.map((d, i) => {
          const barH = Math.max(6, (d.value / maxVal) * innerH);
          const x = padX + i * slotW + (slotW - barW) / 2;
          const y = padTop + (innerH - barH);
          return (
            <g key={d.label}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="6"
                fill={barColor}
                stroke="var(--ink)"
                strokeWidth="1"
              />
              <text
                x={x + barW / 2}
                y={y - 5}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="var(--ink)"
              >
                {d.value}
              </text>
              <text
                x={x + barW / 2}
                y={height - 6}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill="var(--muted)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DonutGauge({
  percent,
  label,
  color = "var(--blue)",
}: {
  percent: number;
  label: string;
  color?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 40;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;

  return (
    <div className="flex items-center gap-4">
      <svg
        width="104"
        height="104"
        viewBox="0 0 104 104"
        role="img"
        aria-label={`${label}: ${clamped}%`}
      >
        <circle
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke="var(--sage)"
          strokeWidth="12"
        />
        <circle
          cx="52"
          cy="52"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeDasharray={`${dash} ${c}`}
          strokeLinecap="round"
          transform="rotate(-90 52 52)"
        />
        <text
          x="52"
          y="56"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill="var(--ink)"
        >
          {clamped}%
        </text>
      </svg>
      <div>
        <p className="text-sm font-semibold text-[var(--p-ink)]">{label}</p>
        <p className="text-sm text-[var(--p-slate)]">Live threshold gauge</p>
      </div>
    </div>
  );
}
