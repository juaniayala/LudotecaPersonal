"use client";

import type { Game } from "@/db/types";
import { GameBoxCard } from "./GameBoxCard";

interface WoodenShelfRowProps {
  title?: string;
  subtitle?: string;
  totalInGroup?: number;
  games: Game[];
  onSelectGame: (game: Game) => void;
  showPlaque: boolean;
}

export function WoodenShelfRow({
  title,
  subtitle,
  totalInGroup,
  games,
  onSelectGame,
  showPlaque,
}: WoodenShelfRowProps) {
  const countToShow = totalInGroup ?? games.length;

  return (
    <section className="mb-6 sm:mb-9">
      {/* Shelf Header / Brass Nameplate when grouped */}
      {title && (
        <div className="mb-1.5 flex items-center justify-between gap-2 px-1 sm:mb-2">
          <div className="inline-flex min-w-0 items-center gap-2">
            <span className="brass-plate truncate rounded px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider sm:px-3 sm:py-1 sm:text-xs">
              {title}
            </span>
            {subtitle && (
              <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
                {subtitle}
              </span>
            )}
          </div>
          <span className="shrink-0 text-[11px] font-medium text-[var(--text-muted)] sm:text-xs">
            {countToShow} {countToShow === 1 ? "juego" : "juegos"}
          </span>
        </div>
      )}

      {/* Wooden Alcove + Resting Boxes */}
      <div className="wooden-alcove rounded-t-md px-2.5 pt-5 pb-2.5 sm:px-8 sm:pt-9 sm:pb-3">
        <div className="flex flex-wrap items-end justify-around gap-x-3 gap-y-6 sm:justify-start sm:gap-x-8 sm:gap-y-8">
          {games.map((game) => (
            <GameBoxCard
              key={game.id}
              game={game}
              onSelect={onSelectGame}
              showPlaque={showPlaque}
            />
          ))}
        </div>
      </div>

      {/* 3D Wooden Plank Base */}
      <div className="wooden-plank w-full" />
    </section>
  );
}
