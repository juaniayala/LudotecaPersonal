"use client";

import { useEffect, useState } from "react";
import { Clock, Dices, Sparkles, Users, X } from "lucide-react";
import type { Game } from "@/db/types";
import {
  formatPlayers,
  formatPlaytime,
  getBggHexColor,
  getDifficultyInfo,
} from "@/lib/game-utils";
import { StarRating } from "@/components/game/StarRating";

interface RandomPickerModalProps {
  candidates: Game[];
  onClose: () => void;
  onSelectWinner: (game: Game) => void;
}

export function RandomPickerModal({
  candidates,
  onClose,
  onSelectWinner,
}: RandomPickerModalProps) {
  const [rolling, setRolling] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);

  const pool =
    candidates.filter((g) => g.availabilityStatus === "available").length > 0
      ? candidates.filter((g) => g.availabilityStatus === "available")
      : candidates;

  const rollAgain = () => {
    if (pool.length <= 1) {
      setCurrentIdx(0);
      setRolling(false);
      return;
    }
    setRolling(true);
  };

  useEffect(() => {
    if (!rolling) return;
    if (pool.length <= 1) {
      setCurrentIdx(0);
      setRolling(false);
      return;
    }

    let ticks = 0;
    const totalTicks = 14;
    const interval = setInterval(() => {
      ticks++;
      setCurrentIdx(Math.floor(Math.random() * pool.length));
      if (ticks >= totalTicks) {
        clearInterval(interval);
        setRolling(false);
      }
    }, 90);

    return () => clearInterval(interval);
  }, [rolling, pool.length]);

  const picked = pool[currentIdx] || pool[0];
  if (!picked) return null;

  const diff = getDifficultyInfo(picked.weightDifficulty);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-t-2xl border border-amber-500/40 bg-[var(--bg-panel)] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-center text-[var(--text-primary)] shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-400">
          <Sparkles className="h-3.5 w-3.5" />
          {rolling ? "Tirando los dados..." : "¡Hoy sale a mesa!"}
        </div>

        <div className="my-5 flex justify-center">
          <div
            className={`relative overflow-hidden rounded-lg border border-white/15 bg-stone-900 p-1.5 shadow-2xl transition-transform duration-200 ${
              rolling ? "scale-95 opacity-80" : "scale-100"
            }`}
          >
            {picked.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={picked.coverUrl}
                alt={picked.title}
                className="h-56 w-auto object-contain rounded"
              />
            ) : (
              <div className="flex h-56 w-44 items-center justify-center font-serif text-lg font-bold text-amber-100">
                {picked.title}
              </div>
            )}

            {picked.bggRating && (
              <span
                className="bgg-hexagon absolute top-2.5 left-2.5 flex h-9 w-9 items-center justify-center text-xs font-extrabold text-white shadow"
                style={{ backgroundColor: getBggHexColor(picked.bggRating) }}
              >
                {picked.bggRating.toFixed(1)}
              </span>
            )}
          </div>
        </div>

        <h3 className="font-serif text-2xl font-bold">{picked.title}</h3>

        {picked.personalRating > 0 && (
          <div className="mt-1.5 flex justify-center">
            <StarRating value={picked.personalRating} size="sm" readOnly />
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-amber-400" />
            {formatPlayers(picked.minPlayers, picked.maxPlayers)} jug.
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            {formatPlaytime(picked.minPlaytime, picked.maxPlaytime)}
          </span>
          <span className={diff.textColor}>{diff.shortLabel}</span>
        </div>

        <div className="mt-6 flex justify-center gap-2.5">
          <button
            type="button"
            disabled={rolling || pool.length <= 1}
            onClick={rollAgain}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:bg-white/5 disabled:opacity-40"
          >
            <Dices className="h-4 w-4 text-amber-400" />
            Tirar de nuevo
          </button>
          <button
            type="button"
            disabled={rolling}
            onClick={() => {
              onClose();
              onSelectWinner(picked);
            }}
            className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
          >
            Abrir ficha del juego
          </button>
        </div>
      </div>
    </div>
  );
}
