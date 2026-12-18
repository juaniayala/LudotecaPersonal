"use client";

import { useEffect, useState } from "react";
import { BookOpen, Clock, ExternalLink, Users } from "lucide-react";
import type { Game } from "@/db/types";
import {
  formatPlayers,
  formatPlaytime,
  getAvailabilityMeta,
  getBggHexColor,
  getDifficultyInfo,
  getManualMeta,
} from "@/lib/game-utils";
import { StarRating } from "@/components/game/StarRating";
import { WoodenShelfRow } from "./WoodenShelfRow";

export type GroupByOption =
  | "none"
  | "shelf"
  | "category"
  | "difficulty"
  | "stars"
  | "availability";

export type ViewMode = "shelf-detailed" | "shelf-pure" | "list";

interface BookshelfViewProps {
  games: Game[];
  groupBy: GroupByOption;
  viewMode: ViewMode;
  onSelectGame: (game: Game) => void;
  onQuickRate?: (game: Game, rating: number) => void;
}

function chunkArray<T>(items: T[], perRow: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += perRow) {
    chunks.push(items.slice(i, i + perRow));
  }
  return chunks;
}

interface ShelfPlankRow {
  title?: string;
  subtitle?: string;
  totalInGroup?: number;
  games: Game[];
}

function buildShelfPlanks(
  games: Game[],
  groupBy: GroupByOption,
  boxesPerPlank: number
): ShelfPlankRow[] {
  if (groupBy === "none") {
    return chunkArray(games, boxesPerPlank).map((chunk) => ({ games: chunk }));
  }

  const map = new Map<string, Game[]>();
  const push = (key: string, g: Game) => {
    const list = map.get(key) ?? [];
    list.push(g);
    map.set(key, list);
  };

  let orderedGroups: Array<{ title: string; games: Game[] }> = [];

  if (groupBy === "shelf") {
    for (const g of games) {
      push(g.shelfName || "Estante General", g);
    }
    orderedGroups = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b, "es"))
      .map(([title, list]) => ({ title, games: list }));
  } else if (groupBy === "category") {
    for (const g of games) {
      const primaryCat = g.categories[0] || "Sin categoría";
      push(primaryCat, g);
    }
    orderedGroups = Array.from(map.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(([title, list]) => ({ title, games: list }));
  } else if (groupBy === "difficulty") {
    const order = [
      "Ligero",
      "Medio-Ligero",
      "Medio",
      "Medio-Pesado",
      "Pesado",
      "S/D",
    ];
    for (const g of games) {
      const info = getDifficultyInfo(g.weightDifficulty);
      push(info.shortLabel, g);
    }
    orderedGroups = order
      .filter((k) => map.has(k))
      .map((k) => ({
        title: k === "S/D" ? "Dificultad sin clasificar" : `Dificultad: ${k}`,
        games: map.get(k)!,
      }));
  } else if (groupBy === "stars") {
    const buckets: Array<{ key: string; match: (r: number) => boolean }> = [
      { key: "5 ★ — Imprescindibles", match: (r) => r >= 4.75 },
      { key: "4 ★ — Muy buenos", match: (r) => r >= 3.75 && r < 4.75 },
      { key: "3 ★ — Entretenidos", match: (r) => r >= 2.75 && r < 3.75 },
      { key: "1–2 ★ — Ocasionales", match: (r) => r > 0 && r < 2.75 },
      { key: "Pendientes de calificar", match: (r) => r === 0 },
    ];
    for (const g of games) {
      const b = buckets.find((bk) => bk.match(g.personalRating))!;
      push(b.key, g);
    }
    orderedGroups = buckets
      .filter((b) => map.has(b.key))
      .map((b) => ({ title: b.key, games: map.get(b.key)! }));
  } else {
    const availOrder = [
      { key: "available", label: "Disponibles en Estante" },
      { key: "playing", label: "En Mesa Jugando" },
      { key: "loaned", label: "Prestados" },
      { key: "maintenance", label: "En Revisión" },
      { key: "wishlist", label: "Lista de Deseos" },
    ];
    for (const g of games) {
      push(g.availabilityStatus, g);
    }
    orderedGroups = availOrder
      .filter((a) => map.has(a.key))
      .map((a) => ({ title: a.label, games: map.get(a.key)! }));
  }

  // Sub-chunk each group into wooden planks so every horizontal row sits on wood!
  const planks: ShelfPlankRow[] = [];
  for (const grp of orderedGroups) {
    const subChunks = chunkArray(grp.games, boxesPerPlank);
    subChunks.forEach((chunk, idx) => {
      planks.push({
        title: idx === 0 ? grp.title : undefined,
        totalInGroup: idx === 0 ? grp.games.length : undefined,
        games: chunk,
      });
    });
  }
  return planks;
}

export function BookshelfView({
  games,
  groupBy,
  viewMode,
  onSelectGame,
  onQuickRate,
}: BookshelfViewProps) {
  const [boxesPerPlank, setBoxesPerPlank] = useState(6);

  useEffect(() => {
    function updatePerPlank() {
      const w = window.innerWidth;
      if (w < 640) {
        setBoxesPerPlank(2);
      } else if (w < 900) {
        setBoxesPerPlank(3);
      } else if (w < 1180) {
        setBoxesPerPlank(4);
      } else {
        setBoxesPerPlank(6);
      }
    }
    updatePerPlank();
    window.addEventListener("resize", updatePerPlank);
    return () => window.removeEventListener("resize", updatePerPlank);
  }, []);

  if (viewMode === "list") {
    return (
      <>
        {/* Mobile Card List (< md) — Zero horizontal table scroll on phones */}
        <div className="space-y-2.5 md:hidden">
          {games.map((game) => {
            const avail = getAvailabilityMeta(
              game.availabilityStatus,
              game.loanedTo
            );
            const diff = getDifficultyInfo(game.weightDifficulty);
            const manual = getManualMeta(game.manualStatus);

            return (
              <div
                key={game.id}
                onClick={() => onSelectGame(game)}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-3 shadow active:scale-[0.99]"
              >
                {/* Uncropped Mini Cover */}
                <div className="relative flex h-20 w-16 shrink-0 items-center justify-center rounded bg-stone-900/70 p-1">
                  {game.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={game.coverUrl}
                      alt={game.title}
                      className="max-h-full max-w-full object-contain rounded-[2px]"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-amber-100">
                      CAJA
                    </span>
                  )}
                  {game.bggRating && (
                    <span
                      className="bgg-hexagon absolute -top-1 -left-1 flex h-6 w-6 items-center justify-center text-[10px] font-extrabold text-white shadow"
                      style={{
                        backgroundColor: getBggHexColor(game.bggRating),
                      }}
                    >
                      {game.bggRating.toFixed(1)}
                    </span>
                  )}
                </div>

                {/* Metadata */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {game.title}
                    </h3>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${avail.badgeClass}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${avail.dotColor}`}
                      />
                      {avail.shortLabel}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-amber-500" />
                      {formatPlayers(game.minPlayers, game.maxPlayers)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 text-amber-500" />
                      {formatPlaytime(game.minPlaytime, game.maxPlaytime)}
                    </span>
                    <span className={`font-medium ${diff.textColor}`}>
                      {diff.shortLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <div onClick={(e) => e.stopPropagation()}>
                      <StarRating
                        value={game.personalRating}
                        size="sm"
                        readOnly={!onQuickRate}
                        onChange={(val) => onQuickRate?.(game, val)}
                      />
                    </div>

                    {game.manualUrl ? (
                      <a
                        href={game.manualUrl}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-md bg-teal-500/15 px-2 py-0.5 text-[11px] font-semibold text-teal-300"
                      >
                        <BookOpen className="h-3 w-3" />
                        Manual
                      </a>
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {manual.shortLabel}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] shadow-xl md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-subtle)] bg-black/15 text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3">Juego</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3">BGG</th>
                  <th className="px-3 py-3">Mi Ranking</th>
                  <th className="px-3 py-3">Jugadores</th>
                  <th className="px-3 py-3">Tiempo</th>
                  <th className="px-3 py-3">Dificultad</th>
                  <th className="px-3 py-3">Categorías</th>
                  <th className="px-3 py-3">Manual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {games.map((game) => {
                  const avail = getAvailabilityMeta(
                    game.availabilityStatus,
                    game.loanedTo
                  );
                  const diff = getDifficultyInfo(game.weightDifficulty);
                  const manual = getManualMeta(game.manualStatus);

                  return (
                    <tr
                      key={game.id}
                      onClick={() => onSelectGame(game)}
                      className="cursor-pointer transition-colors hover:bg-amber-500/5"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-3">
                          {game.coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={game.coverUrl}
                              alt={game.title}
                              className="h-14 w-12 rounded bg-stone-900/60 p-0.5 object-contain"
                            />
                          ) : (
                            <div className="flex h-14 w-12 items-center justify-center rounded bg-stone-800 text-[10px] font-bold">
                              CAJA
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-[var(--text-primary)]">
                              {game.title}
                            </div>
                            <div className="text-xs text-[var(--text-muted)]">
                              {game.yearPublished || "—"}
                              {game.shelfName ? ` · ${game.shelfName}` : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${avail.badgeClass}`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${avail.dotColor}`}
                          />
                          {avail.shortLabel}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        {game.bggRating ? (
                          <span
                            className="bgg-hexagon inline-flex h-7 w-7 items-center justify-center text-xs font-bold text-white"
                            style={{
                              backgroundColor: getBggHexColor(game.bggRating),
                            }}
                          >
                            {game.bggRating.toFixed(1)}
                          </span>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">
                            —
                          </span>
                        )}
                      </td>
                      <td
                        className="px-3 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StarRating
                          value={game.personalRating}
                          size="sm"
                          readOnly={!onQuickRate}
                          onChange={(val) => onQuickRate?.(game, val)}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-amber-500" />
                          {formatPlayers(game.minPlayers, game.maxPlayers)}
                          {game.bestPlayers && (
                            <span className="text-[var(--text-muted)]">
                              (ideal {game.bestPlayers})
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-500" />
                          {formatPlaytime(game.minPlaytime, game.maxPlaytime)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <span className={`font-medium ${diff.textColor}`}>
                          {diff.shortLabel}
                        </span>
                        {game.weightDifficulty && (
                          <span className="ml-1 text-[var(--text-muted)]">
                            ({game.weightDifficulty.toFixed(1)})
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex max-w-[200px] flex-wrap gap-1">
                          {game.categories.slice(0, 2).map((cat) => (
                            <span
                              key={cat}
                              className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
                            >
                              {cat}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        {game.manualUrl ? (
                          <a
                            href={game.manualUrl}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-medium text-teal-400 hover:underline"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            {manual.shortLabel}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-[var(--text-muted)]">
                            {manual.shortLabel}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  const planks = buildShelfPlanks(games, groupBy, boxesPerPlank);
  const showPlaque = viewMode === "shelf-detailed";

  return (
    <div>
      {planks.map((plank, idx) => (
        <WoodenShelfRow
          key={plank.title ? `${plank.title}-${idx}` : `row-${idx}`}
          title={plank.title}
          subtitle={plank.subtitle}
          totalInGroup={plank.totalInGroup}
          games={plank.games}
          onSelectGame={onSelectGame}
          showPlaque={showPlaque}
        />
      ))}
    </div>
  );
}
