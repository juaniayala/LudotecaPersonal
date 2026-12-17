"use client";

import { getDifficultyInfo } from "@/lib/game-utils";

interface DifficultyMeterProps {
  weight: number | null;
  compact?: boolean;
}

export function DifficultyMeter({
  weight,
  compact = false,
}: DifficultyMeterProps) {
  const info = getDifficultyInfo(weight);

  if (compact) {
    return (
      <span
        className="inline-flex items-center gap-1 text-[11px]"
        title={`Dificultad BGG: ${
          weight ? `${weight.toFixed(2)} / 5` : "Sin datos"
        } (${info.label})`}
      >
        <span className="inline-flex gap-0.5">
          {[1, 2, 3, 4, 5].map((step) => (
            <span
              key={step}
              className={`h-1.5 w-1.5 rounded-full ${
                weight && step <= info.level
                  ? info.barColor
                  : "bg-stone-500/35"
              }`}
            />
          ))}
        </span>
        <span className="opacity-85">{info.shortLabel}</span>
      </span>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className={`text-sm font-semibold ${info.textColor}`}>
          {info.shortLabel}
        </span>
        <span className="text-xs opacity-75 tabular-nums">
          {weight ? `${weight.toFixed(2)} / 5.0` : "Sin peso BGG"}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`h-2 rounded-sm transition-colors ${
              weight && step <= info.level
                ? info.barColor
                : "bg-stone-500/25"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
