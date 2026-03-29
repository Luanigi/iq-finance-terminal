"use client";

import { useId, useMemo, useState } from "react";

import type { TerminalChartData } from "@/lib/terminal/types";

type TerminalPriceChartProps = {
  chart: TerminalChartData;
};

const CHART_WIDTH = 720;
const CHART_HEIGHT = 220;
const CHART_PADDING = {
  top: 16,
  right: 18,
  bottom: 28,
  left: 18,
};

export default function TerminalPriceChart({
  chart,
}: TerminalPriceChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const gradientId = useId();

  const derived = useMemo(() => {
    const values = chart.points.map((point) => point.value);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const xSpan = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
    const ySpan = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
    const safeRange = maxValue - minValue || 1;

    const points = chart.points.map((point, index) => {
      const x =
        CHART_PADDING.left +
        (index / Math.max(chart.points.length - 1, 1)) * xSpan;
      const y =
        CHART_PADDING.top +
        (1 - (point.value - minValue) / safeRange) * ySpan;

      return { ...point, x, y };
    });

    const path = points
      .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
      .join(" ");

    const areaPath = `${path} L ${points[points.length - 1]?.x ?? 0} ${
      CHART_HEIGHT - CHART_PADDING.bottom
    } L ${points[0]?.x ?? 0} ${CHART_HEIGHT - CHART_PADDING.bottom} Z`;

    return {
      points,
      path,
      areaPath,
      xSpan,
      ySpan,
      minValue,
      maxValue,
    };
  }, [chart]);

  const activePoint =
    hoveredIndex === null
      ? derived.points[derived.points.length - 1]
      : derived.points[hoveredIndex];

  return (
    <div
      className="mt-2 rounded-2xl border p-4"
      style={{
        borderColor: "var(--terminal-border)",
        background:
          "linear-gradient(180deg, color-mix(in srgb, var(--terminal-panel) 70%, transparent) 0%, color-mix(in srgb, var(--terminal-shell) 86%, transparent) 100%)",
      }}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-[var(--terminal-bright)]">{chart.title}</p>
          {chart.subtitle ? (
            <p className="text-xs text-[var(--terminal-muted)]">{chart.subtitle}</p>
          ) : null}
        </div>
        <div className="text-right">
          <p className="text-sm text-[var(--terminal-accent)]">
            {activePoint?.label ?? chart.endLabel}
          </p>
          <p className="text-xs text-[var(--terminal-muted)]">
            {activePoint?.date ?? ""}
          </p>
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-56 w-full overflow-visible"
          role="img"
          aria-label={chart.title}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--terminal-accent)"
                stopOpacity="0.35"
              />
              <stop
                offset="100%"
                stopColor="var(--terminal-accent)"
                stopOpacity="0.02"
              />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((ratio) => {
            const y = CHART_PADDING.top + ratio * derived.ySpan;

            return (
              <line
                key={ratio}
                x1={CHART_PADDING.left}
                y1={y}
                x2={CHART_WIDTH - CHART_PADDING.right}
                y2={y}
                stroke="var(--terminal-border)"
                strokeDasharray="4 6"
                strokeWidth="1"
              />
            );
          })}

          <path d={derived.areaPath} fill={`url(#${gradientId})`} />
          <path
            d={derived.path}
            fill="none"
            stroke="var(--terminal-accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {derived.points.map((point, index) => (
            <g key={`${point.timestamp}-${index}`}>
              <line
                x1={point.x}
                y1={CHART_PADDING.top}
                x2={point.x}
                y2={CHART_HEIGHT - CHART_PADDING.bottom}
                stroke="transparent"
                strokeWidth={Math.max(derived.xSpan / chart.points.length, 14)}
                onMouseEnter={() => setHoveredIndex(index)}
              />
              {hoveredIndex === index ? (
                <>
                  <line
                    x1={point.x}
                    y1={CHART_PADDING.top}
                    x2={point.x}
                    y2={CHART_HEIGHT - CHART_PADDING.bottom}
                    stroke="var(--terminal-accent)"
                    strokeOpacity="0.28"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r="5"
                    fill="var(--terminal-shell)"
                    stroke="var(--terminal-accent-strong)"
                    strokeWidth="2"
                  />
                </>
              ) : null}
            </g>
          ))}

          <text
            x={CHART_PADDING.left}
            y={CHART_HEIGHT - 6}
            fill="var(--terminal-muted)"
            fontSize="11"
          >
            {chart.startLabel}
          </text>
          <text
            x={CHART_WIDTH - CHART_PADDING.right}
            y={CHART_HEIGHT - 6}
            textAnchor="end"
            fill="var(--terminal-muted)"
            fontSize="11"
          >
            {chart.endLabel}
          </text>
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-[var(--terminal-muted)]">low: {chart.minLabel}</span>
        <span className="text-[var(--terminal-accent)]">
          range return: {chart.changeLabel}
        </span>
        <span className="text-[var(--terminal-muted)]">high: {chart.maxLabel}</span>
      </div>
    </div>
  );
}
