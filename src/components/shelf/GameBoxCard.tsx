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
      className="group relative flex max-w-[144px] flex-col items-center justify-end text-left focus:outline-none sm:max-w-[245px]"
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
              className="block h-[138px] w-auto max-w-[138px] object-contain sm:h-[215px] sm:max-w-[245px]"
            />
          ) : (
            /* Fallback Cardboard Box Cover when game has no image */
            <div className="flex h-[138px] w-[108px] flex-col items-center justify-between bg-gradient-to-br from-amber-900 via-stone-800 to-stone-950 p-2.5 text-center sm:h-[215px] sm:w-[165px] sm:p-3">
              <span className="text-[9px] uppercase tracking-widest text-amber-300/75 sm:text-[10px]">
                {game.yearPublished || "Ludoteca"}
              </span>
              <span className="line-clamp-4 font-serif text-xs font-bold leading-snug text-amber-50 sm:text-base">
                {game.title}
              </span>
              <span className="text-[9px] text-amber-200/70 sm:text-[10px]">
                {formatPlayers(game.minPlayers, game.maxPlayers)} jug.
              </span>
            </div>
          )}

          {/* Subtle top cardboard sheen */}
          <div className="pointer-events-none absolute inset-0 rounded-[4px] ring-1 ring-inset ring-white/20" />

          {/* Top-Left: BGG Score Hexagon */}
          {game.bggRating && game.bggRating > 0 ? (
            <div
              className="bgg-hexagon absolute top-1 left-1 flex h-6 w-6 items-center justify-center text-[10px] font-extrabold text-white shadow-md sm:top-1.5 sm:left-1.5 sm:h-7 sm:w-7 sm:text-[11px]"
              style={{ backgroundColor: getBggHexColor(game.bggRating) }}
              title={`Puntuación BoardGameGeek: ${game.bggRating.toFixed(2)}`}
            >
              {game.bggRating.toFixed(1)}
            </div>
          ) : null}

          {/* Top-Right: Manual & Availability Indicators */}
          <div className="absolute top-1 right-1 flex items-center gap-1 sm:top-1.5 sm:right-1.5">
            {manualOk && (
              <span
                className={`flex h-5 items-center gap-0.5 rounded px-1 text-[9px] font-semibold backdrop-blur-sm border shadow sm:h-6 sm:px-1.5 sm:text-[10px] ${
                  game.manualStatus === "pdf_local"
                    ? "bg-teal-950/90 text-teal-200 border-teal-400/40"
                    : "bg-stone-900/85 text-amber-100 border-white/20"
                }`}
                title={manual.label}
              >
                <BookOpen className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                {game.manualStatus === "pdf_local" && (
                  <span className="hidden xs:inline sm:inline">PDF</span>
                )}
              </span>
            )}
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full bg-stone-950/80 border border-white/20 shadow sm:h-5 sm:w-5"
              title={avail.label}
            >
              <span
                className={`h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5 ${avail.dotColor}`}
              />
            </span>
          </div>

          {/* Loaned / Status Ribbon across bottom of box when not available */}
          {game.availabilityStatus !== "available" && (
            <div
              className={`absolute inset-x-0 bottom-0 truncate border-t px-1.5 py-0.5 text-center text-[9px] font-bold tracking-wide backdrop-blur-md sm:px-2 sm:py-1 sm:text-[10px] ${avail.badgeClass}`}
            >
              {avail.shortLabel}
            </div>
          )}

          {/* Hover Quick-Overlay Sheet (Desktop pointer devices only so touch taps stay crisp) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-full bg-gradient-to-t from-stone-950 via-stone-950/95 to-stone-950/75 p-2.5 text-stone-100 opacity-0 transition-all duration-200 sm:block sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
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

      {/* Slim Shelf Label under the box */}
      {showPlaque && (
        <div className="mt-1.5 flex w-full max-w-[138px] flex-col items-center text-center sm:mt-2 sm:max-w-[185px]">
          <span className="line-clamp-1 text-[11px] font-semibold tracking-tight text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-gold)] sm:text-xs">
            {game.title}
          </span>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-[var(--text-secondary)] sm:gap-1.5 sm:text-[11px]">
            {game.personalRating > 0 ? (
              <StarRating value={game.personalRating} size="xs" readOnly />
            ) : (
              <span className="text-[9px] opacity-60 sm:text-[10px]">S/C</span>
            )}
            <span className="opacity-40">·</span>
            <span>{formatPlayers(game.minPlayers, game.maxPlayers)}j</span>
            {game.maxPlaytime && (
              <>
                <span className="opacity-40 sm:hidden">·</span>
                <span className="sm:hidden">{game.maxPlaytime}m</span>
              </>
            )}
          </div>
        </div>
      )}
    </button>
  );
}
