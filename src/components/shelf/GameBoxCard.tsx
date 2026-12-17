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
      className="group relative flex flex-col items-center justify-end text-left focus:outline-none"
      aria-label={`Ver detalles de ${game.title}`}
    >
      {/* Physical Board Game Box Wrapper (Full Uncropped Cover) */}
      <div className="relative flex items-end justify-center">
        <div
          className={`boardgame-box-shadow relative overflow-hidden rounded-[4px] border border-white/15 bg-stone-900 ${
            isUnavailable ? "opacity-75 saturate-[0.75]" : ""
          }`}
        >
          {game.coverUrl && !imgFailed ? (
            // Full cover image preserving natural aspect ratio (zero cropping!)
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={game.coverUrl}
              alt={`Portada de ${game.title}`}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="block h-[175px] w-auto max-w-[210px] object-contain sm:h-[215px] sm:max-w-[245px]"
            />
          ) : (
            /* Fallback Cardboard Box Cover when game has no image */
            <div className="flex h-[175px] w-[140px] flex-col items-center justify-between bg-gradient-to-br from-amber-900 via-stone-800 to-stone-950 p-3 text-center sm:h-[215px] sm:w-[165px]">
              <span className="text-[10px] uppercase tracking-widest text-amber-300/75">
                {game.yearPublished || "Ludoteca"}
              </span>
              <span className="line-clamp-4 font-serif text-sm font-bold leading-snug text-amber-50 sm:text-base">
                {game.title}
              </span>
              <span className="text-[10px] text-amber-200/70">
                {formatPlayers(game.minPlayers, game.maxPlayers)} jug.
              </span>
            </div>
          )}

          {/* Subtle top cardboard sheen */}
          <div className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-white/20" />

          {/* Top-Left: BGG Score Hexagon */}
          {game.bggRating && game.bggRating > 0 ? (
            <div
              className="bgg-hexagon absolute top-1.5 left-1.5 flex h-7 w-7 items-center justify-center text-[11px] font-extrabold text-white shadow-md"
              style={{ backgroundColor: getBggHexColor(game.bggRating) }}
              title={`Puntuación BoardGameGeek: ${game.bggRating.toFixed(2)}`}
            >
              {game.bggRating.toFixed(1)}
            </div>
          ) : null}

          {/* Top-Right: Manual & Availability Indicators */}
          <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
            {manualOk && (
              <span
                className={`flex h-6 items-center gap-0.5 rounded px-1.5 text-[10px] font-semibold backdrop-blur-sm border shadow ${
                  game.manualStatus === "pdf_local"
                    ? "bg-teal-950/90 text-teal-200 border-teal-400/40"
                    : "bg-stone-900/85 text-amber-100 border-white/20"
                }`}
                title={manual.label}
              >
                <BookOpen className="h-3 w-3" />
                {game.manualStatus === "pdf_local" && <span>PDF</span>}
              </span>
            )}
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full bg-stone-950/80 border border-white/20 shadow"
              title={avail.label}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${avail.dotColor}`} />
            </span>
          </div>

          {/* Loaned / Status Ribbon across bottom of box when not available */}
          {game.availabilityStatus !== "available" && (
            <div
              className={`absolute inset-x-0 bottom-0 border-t px-2 py-1 text-center text-[10px] font-bold tracking-wide backdrop-blur-md ${avail.badgeClass}`}
            >
              {avail.shortLabel}
            </div>
          )}

          {/* Hover Quick-Overlay Sheet (bottom slide-up on desktop hover) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-stone-950 via-stone-950/95 to-stone-950/75 p-2.5 text-stone-100 opacity-0 transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <p className="line-clamp-1 text-xs font-bold text-amber-100">
              {game.title}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-stone-200">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3 text-amber-400" />
                {formatPlayers(game.minPlayers, game.maxPlayers)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-400" />
                {formatPlaytime(game.minPlaytime, game.maxPlaytime)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px]">
              <span className={diff.textColor}>{diff.shortLabel}</span>
              {game.categories[0] && (
                <span className="truncate max-w-[95px] text-stone-300">
                  {game.categories[0]}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Optional Slim Museum/Shelf Label under the box */}
      {showPlaque && (
        <div className="mt-2 flex w-full max-w-[185px] flex-col items-center text-center">
          <span className="line-clamp-1 text-xs font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors">
            {game.title}
          </span>
          <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
            {game.personalRating > 0 ? (
              <StarRating value={game.personalRating} size="xs" readOnly />
            ) : (
              <span className="text-[10px] opacity-60">Sin estrellas</span>
            )}
            <span className="opacity-40">·</span>
            <span>{formatPlayers(game.minPlayers, game.maxPlayers)}j</span>
          </div>
        </div>
      )}
    </button>
  );
}
