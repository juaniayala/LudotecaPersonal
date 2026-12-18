"use client";

import { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number; // 0 to 5 (supports 0.5 steps)
  onChange?: (nextValue: number) => void;
  size?: "xs" | "sm" | "md" | "lg";
  readOnly?: boolean;
  showValue?: boolean;
}

const SIZE_MAP = {
  xs: "w-3 h-3",
  sm: "w-3.5 h-3.5",
  md: "w-6 h-6 sm:w-5 sm:h-5",
  lg: "w-7 h-7 sm:w-6 sm:h-6",
};

export function StarRating({
  value,
  onChange,
  size = "md",
  readOnly = false,
  showValue = false,
}: StarRatingProps) {
  const [hoverVal, setHoverVal] = useState<number | null>(null);
  const displayVal = hoverVal !== null ? hoverVal : value;
  const iconClass = SIZE_MAP[size];

  const handleClick = (starIndex: number, isLeftHalf: boolean) => {
    if (readOnly || !onChange) return;
    const target = isLeftHalf ? starIndex - 0.5 : starIndex;
    onChange(value === target ? 0 : target);
  };

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => !readOnly && setHoverVal(null)}
    >
      <div className="inline-flex items-center gap-1 sm:gap-0.5">
        {[1, 2, 3, 4, 5].map((starIdx) => {
          const full = displayVal >= starIdx;
          const half = !full && displayVal >= starIdx - 0.5;

          return (
            <div
              key={starIdx}
              className={`relative inline-flex ${
                readOnly
                  ? ""
                  : "cursor-pointer py-0.5 transition-transform active:scale-125 sm:hover:scale-110"
              }`}
              onMouseMove={(e) => {
                if (readOnly) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const isLeft = e.clientX - rect.left < rect.width / 2;
                setHoverVal(isLeft ? starIdx - 0.5 : starIdx);
              }}
              onClick={(e) => {
                if (readOnly) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const isLeft = e.clientX - rect.left < rect.width / 2;
                handleClick(starIdx, isLeft);
              }}
              title={
                readOnly
                  ? `${value} estrellas`
                  : `Calificar con ${hoverVal ?? starIdx} estrellas`
              }
            >
              {/* Background empty star */}
              <Star
                className={`${iconClass} text-stone-500/45 stroke-[1.75]`}
              />

              {/* Filled full or half overlay */}
              {(full || half) && (
                <span
                  className="pointer-events-none absolute inset-y-0.5 left-0 overflow-hidden"
                  style={{ width: half ? "50%" : "100%" }}
                >
                  <Star
                    className={`${iconClass} fill-amber-400 text-amber-400 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]`}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {showValue && (
        <span className="ml-1 text-xs font-semibold text-amber-300/90 tabular-nums">
          {value > 0 ? value.toFixed(value % 1 === 0 ? 0 : 1) : "S/C"}
        </span>
      )}
    </div>
  );
}
