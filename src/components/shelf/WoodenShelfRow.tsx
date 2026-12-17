"use client";

import type { Game } from "@/db/types";
import { GameBoxCard } from "./GameBoxCard";

interface WoodenShelfRowProps {
  title?: string;
  subtitle?: string;
  games: Game[];
  onSelectGame: (game: Game) => void;
  showPlaque: boolean;
}

export function WoodenShelfRow({
  title,
  subtitle,
  games,
  onSelectGame,
  showPlaque,
}: WoodenShelfRowProps) {
  return (
    <section className="mb-9">
      {/* Shelf Header / Brass Nameplate when grouped */}
      {title && (
        <div className="mb-2 flex items-center justify-between px-1">
          <div className="inline-flex items-center gap-2.5">
            <span className="brass-plate rounded px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
              {title}
            </span>
            {subtitle && (
              <span className="text-xs text-[var(--text-muted)]">
                {subtitle}
              </span>
            )}
          </div>
          <span className="text-xs font-medium text-[var(--text-muted)]">
            {games.length} {games.length === 1 ? "juego" : "juegos"}
          </span>
        </div>
      )}

      {/* Wooden Alcove + Resting Boxes */}
      <div className="wooden-alcove rounded-t-md px-4 pt-7 pb-3 sm:px-8 sm:pt-9">
        <div className="flex flex-wrap items-end justify-center gap-x-6 gap-y-8 sm:justify-start sm:gap-x-8">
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
