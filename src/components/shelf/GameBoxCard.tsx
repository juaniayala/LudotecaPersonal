"use client";

import { useState } from "react";
import { BookOpen, Clock, Users } from "lucide-react";
import type { Game } from "@/db/types";
import {
  formatPlayers,
  formatPlaytime,
  getAvailabilityMeta,
  getBggHexColor,
  getDifficultyInfo,
  getManualMeta,
  hasManualAvailable,
} from "@/lib/game-utils";
import { StarRating } from "@/components/game/StarRating";

interface GameBoxCardProps {
  game: Game;
  onSelect: (game: Game) => void;
  showPlaque?: boolean;
}

export function GameBoxCard({
  game,
  onSelect,
  showPlaque = true,
}: GameBoxCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const avail = getAvailabilityMeta(game.availabilityStatus, game.loanedTo);
  const manual = getManualMeta(game.manualStatus);
  const manualOk = hasManualAvailable(game);
  const diff = getDifficultyInfo(game.weightDifficulty);
  const isUnavailable =
    game.availabilityStatus === "loaned" ||
    game.availabilityStatus === "maintenance";

  return (
    <button
      type="button"
      onClick={() => onSelect(game)}
      className={`group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-amber-500/45 hover:shadow-xl active:scale-[0.98] focus:outline-none ${
        isUnavailable ? "opacity-80" : ""
      }`}
      aria-label={`Ver detalles de ${game.title}`}
    >
      {/* Full Uncropped Cover Area */}
      <div className="relative flex aspect-[4/4.3] w-full items-center justify-center overflow-hidden bg-black/25 p-2.5 sm:p-3">
        {game.coverUrl && !imgFailed ? (
          // Full cover image preserving natural aspect ratio (zero cropping)
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={game.coverUrl}
            alt={`Portada de ${game.title}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`max-h-full max-w-full rounded-md object-contain shadow-md transition-transform duration-200 group-hover:scale-[1.03] ${
              isUnavailable ? "saturate-[0.7]" : ""
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-between rounded-lg bg-gradient-to-br from-amber-900/70 via-stone-800 to-stone-950 p-3 text-center">
            <span className="text-[10px] uppercase tracking-widest text-amber-300/75">
              {game.yearPublished || "Ludoteca"}
            </span>
            <span className="line-clamp-4 font-serif text-sm font-bold leading-snug text-amber-50">
              {game.title}
            </span>
            <span className="text-[10px] text-amber-200/70">
              {formatPlayers(game.minPlayers, game.maxPlayers)} jug.
            </span>
          </div>
        )}

        {/* Top-Left: BGG Score Hexagon */}
        {game.bggRating && game.bggRating > 0 ? (
          <div
            className="bgg-hexagon absolute top-2 left-2 flex h-7 w-7 items-center justify-center text-[11px] font-extrabold text-white shadow-md"
            style={{ backgroundColor: getBggHexColor(game.bggRating) }}
            title={`Puntuación BoardGameGeek: ${game.bggRating.toFixed(2)}`}
          >
            {game.bggRating.toFixed(1)}
          </div>
        ) : null}

        {/* Top-Right: Manual & Availability Dot */}
        <div className="absolute top-2 right-2 flex items-center gap-1">
          {manualOk && (
            <span
              className={`flex h-5 items-center gap-0.5 rounded-md border px-1.5 text-[9px] font-semibold backdrop-blur-sm shadow sm:h-6 sm:text-[10px] ${
                game.manualStatus === "pdf_local"
                  ? "border-teal-400/40 bg-teal-950/90 text-teal-200"
                  : "border-white/20 bg-stone-900/85 text-amber-100"
              }`}
              title={manual.label}
            >
              <BookOpen className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
              {game.manualStatus === "pdf_local" && <span>PDF</span>}
            </span>
          )}
          <span
            className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 bg-stone-950/80 shadow"
            title={avail.label}
          >
            <span className={`h-2.5 w-2.5 rounded-full ${avail.dotColor}`} />
          </span>
        </div>

        {/* Status Ribbon when Loaned / Maintenance / Playing */}
        {game.availabilityStatus !== "available" && (
          <div
            className={`absolute inset-x-0 bottom-0 truncate border-t px-2 py-0.5 text-center text-[10px] font-bold tracking-wide backdrop-blur-md ${avail.badgeClass}`}
          >
            {avail.shortLabel}
          </div>
        )}
      </div>

      {/* Card Footer Metadata */}
      {showPlaque && (
        <div className="flex flex-1 flex-col justify-between gap-1.5 p-2.5 sm:p-3">
          <div>
            <h3 className="line-clamp-1 text-xs font-bold text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-gold)] sm:text-sm">
              {game.title}
            </h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3 text-amber-500" />
                {formatPlayers(game.minPlayers, game.maxPlayers)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-500" />
                {formatPlaytime(game.minPlaytime, game.maxPlaytime)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 border-t border-[var(--border-subtle)] pt-1.5 text-[10px]">
            {game.personalRating > 0 ? (
              <StarRating value={game.personalRating} size="xs" readOnly />
            ) : (
              <span className="opacity-55">Sin estrellas</span>
            )}
            <span className={`font-semibold ${diff.textColor}`}>
              {diff.shortLabel}
            </span>
          </div>
        </div>
      )}
    </button>
  );
}
