"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Dices,
  KeyRound,
  Library,
  Loader2,
  Lock,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import type { Game } from "@/db/types";
import { getDifficultyInfo, hasManualAvailable } from "@/lib/game-utils";
import {
  BookshelfView,
  type GroupByOption,
  type ViewMode,
} from "@/components/shelf/BookshelfView";
import {
  DEFAULT_FILTERS,
  FilterBar,
  type FilterState,
} from "@/components/filters/FilterBar";
import { RandomPickerModal } from "@/components/filters/RandomPickerModal";
import { GameDetailModal } from "@/components/game/GameDetailModal";
import { AddGameModal } from "@/components/game/AddGameModal";
import {
  type PublicSettings,
  SettingsAndStatsModal,
} from "@/components/game/SettingsAndStatsModal";

interface LudotecaClientProps {
  initialGames: Game[];
  initialSettings: PublicSettings;
}

export function LudotecaClient({
  initialGames,
  initialSettings,
}: LudotecaClientProps) {
  const [games, setGames] = useState<Game[]>(initialGames);
  const [settings, setSettings] = useState<PublicSettings>(initialSettings);
  const [theme, setTheme] = useState<"walnut" | "oak">("walnut");

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [groupBy, setGroupBy] = useState<GroupByOption>("none");
  const [viewMode, setViewMode] = useState<ViewMode>("shelf-detailed");

  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRandomModal, setShowRandomModal] = useState(false);
  const [settingsModalTab, setSettingsModalTab] = useState<
    "settings" | "stats" | null
  >(null);
  const [seeding, setSeeding] = useState(false);

  // Hydrate persisted theme & shelf preferences
  useEffect(() => {
    const savedTheme = localStorage.getItem("ludoteca_theme");
    if (savedTheme === "oak" || savedTheme === "walnut") {
      setTheme(savedTheme);
      document.documentElement.setAttribute("data-theme", savedTheme);
    }
    const savedGroup = localStorage.getItem(
      "ludoteca_groupby"
    ) as GroupByOption | null;
    if (savedGroup) setGroupBy(savedGroup);
  }, []);

  function toggleTheme() {
    const next = theme === "walnut" ? "oak" : "walnut";
    setTheme(next);
    localStorage.setItem("ludoteca_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  function handleGroupByChange(next: GroupByOption) {
    setGroupBy(next);
    localStorage.setItem("ludoteca_groupby", next);
  }

  async function refreshAll() {
    const [gRes, sRes] = await Promise.all([
      fetch("/api/games"),
      fetch("/api/settings"),
    ]);
    if (gRes.ok) {
      const gData = await gRes.json();
      setGames(gData.games || []);
    }
    if (sRes.ok) {
      const sData = await sRes.json();
      setSettings(sData);
    }
  }

  async function refreshSettingsOnly() {
    const sRes = await fetch("/api/settings");
    if (sRes.ok) {
      setSettings(await sRes.json());
    }
  }

  async function handleSeedDemoGames() {
    if (!settings.canEdit) {
      setSettingsModalTab("settings");
      return;
    }
    setSeeding(true);
    try {
      const res = await fetch("/api/games/seed", { method: "POST" });
      if (res.ok) {
        await refreshAll();
      }
    } finally {
      setSeeding(false);
    }
  }

  async function handleQuickRate(game: Game, rating: number) {
    if (!settings.canEdit) {
      setSettingsModalTab("settings");
      return;
    }
    const res = await fetch(`/api/games/${game.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ personalRating: rating }),
    });
    if (res.ok) {
      const { game: updated } = await res.json();
      setGames((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
    }
  }

  const allCategories = useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      for (const c of g.categories) set.add(c);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [games]);

  const existingShelves = useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      if (g.shelfName) set.add(g.shelfName);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    const list = games.filter((g) => {
      if (q) {
        const haystack = [
          g.title,
          g.shelfName || "",
          g.notes || "",
          g.loanedTo || "",
          ...g.categories,
          ...g.mechanics,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filters.onlyAvailable) {
        if (
          g.availabilityStatus !== "available" &&
          g.availabilityStatus !== "playing"
        ) {
          return false;
        }
      }

      if (filters.players) {
        if (filters.players === "6+") {
          if (g.maxPlayers < 6) return false;
        } else {
          const count = Number(filters.players);
          if (g.minPlayers > count || g.maxPlayers < count) return false;
        }
      }

      if (filters.maxTime) {
        const effectiveTime = g.maxPlaytime || g.minPlaytime;
        if (!effectiveTime) return false;
        if (filters.maxTime === "120+") {
          if (effectiveTime <= 90) return false;
        } else {
          if (effectiveTime > Number(filters.maxTime)) return false;
        }
      }

      if (filters.difficulty) {
        if (!g.weightDifficulty) return false;
        const lvl = getDifficultyInfo(g.weightDifficulty).level;
        if (String(lvl) !== filters.difficulty) return false;
      }

      if (filters.category) {
        if (!g.categories.includes(filters.category)) return false;
      }

      if (filters.minStars) {
        if (filters.minStars === "unrated") {
          if (g.personalRating > 0) return false;
        } else {
          if (g.personalRating < Number(filters.minStars)) return false;
        }
      }

      if (filters.onlyWithManual && !hasManualAvailable(g)) {
        return false;
      }

      return true;
    });

    list.sort((a, b) => {
      switch (filters.sortBy) {
        case "bgg-desc":
          return (b.bggRating ?? 0) - (a.bggRating ?? 0);
        case "stars-desc":
          return (
            b.personalRating - a.personalRating ||
            (b.bggRating ?? 0) - (a.bggRating ?? 0)
          );
        case "weight-asc":
          return (a.weightDifficulty ?? 99) - (b.weightDifficulty ?? 99);
        case "weight-desc":
          return (b.weightDifficulty ?? 0) - (a.weightDifficulty ?? 0);
        case "recent":
          return b.id - a.id;
        case "title-asc":
        default:
          return a.title.localeCompare(b.title, "es");
      }
    });

    return list;
  }, [games, filters]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) ?? null,
    [games, selectedGameId]
  );

  const availableTotal = games.filter(
    (g) =>
      g.availabilityStatus === "available" || g.availabilityStatus === "playing"
  ).length;
  const loanedTotal = games.filter(
    (g) => g.availabilityStatus === "loaned"
  ).length;

  return (
    <div className="min-h-dvh pb-24 sm:pb-16">
      {/* Top Warm Header (Compact & Thumb-Friendly on Phones) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-4">
          {/* Brand & Live Counters */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-500/25 to-amber-900/30 text-amber-400 shadow-inner sm:h-11 sm:w-11">
              <Library className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-serif text-lg font-bold tracking-tight sm:text-2xl">
                  {settings.ludotecaName}
                </h1>
                <span className="hidden xs:inline-flex shrink-0 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:text-[11px]">
                  {availableTotal} disp.
                </span>
                {loanedTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => setSettingsModalTab("stats")}
                    className="hidden sm:inline-flex shrink-0 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25"
                  >
                    {loanedTotal} {loanedTotal === 1 ? "prestado" : "prestados"}
                  </button>
                )}
              </div>
              <p className="truncate text-[11px] text-[var(--text-muted)] sm:text-xs">
                <span className="sm:hidden">
                  {availableTotal} disp.
                  {loanedTotal > 0 ? ` · ${loanedTotal} prest.` : ""} ·{" "}
                  {games.length} total
                </span>
                <span className="hidden sm:inline">
                  {settings.ludotecaSubtitle} · {games.length}{" "}
                  {games.length === 1
                    ? "juego en colección"
                    : "juegos en colección"}
                </span>
              </p>
            </div>
          </div>

          {/* Actions Toolbar */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Wood Theme Switcher (Walnut vs Oak) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-white/5 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-2"
              title="Cambiar madera de la estantería (Nogal oscuro / Roble claro)"
              aria-label="Cambiar tema de madera"
            >
              {theme === "walnut" ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Madera Roble</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-amber-700 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Madera Nogal</span>
                </>
              )}
            </button>

            {/* Statistics Button */}
            <button
              type="button"
              onClick={() => setSettingsModalTab("stats")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-white/5 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-2"
              title="Ver estadísticas y préstamos"
              aria-label="Estadísticas y préstamos"
            >
              <BarChart3 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden md:inline">Estadísticas</span>
            </button>

            {/* Settings & BGG Token Button */}
            <button
              type="button"
              onClick={() => setSettingsModalTab("settings")}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:bg-white/5 sm:h-auto sm:w-auto sm:gap-1.5 sm:px-3 sm:py-2"
              title="Configurar Token BGG, PIN y Copias de seguridad"
              aria-label="Ajustes"
            >
              <Settings className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden md:inline">Ajustes</span>
              {!settings.hasBggToken && (
                <span
                  className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-400 sm:static"
                  title="Token de BGG pendiente"
                />
              )}
            </button>

            {/* Desktop Add Game or Unlock Button (on mobile, lives in floating bottom bar) */}
            {settings.canEdit ? (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 shadow-md hover:bg-amber-400"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                Agregar Juego
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSettingsModalTab("settings")}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
              >
                <Lock className="h-3.5 w-3.5" />
                Desbloquear
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-2.5 pt-4 sm:px-6 sm:pt-6">
        {games.length === 0 ? (
          /* EMPTY SHELF ONBOARDING */
          <div className="mt-2 sm:mt-4">
            <div className="wooden-alcove rounded-t-xl px-4 py-10 text-center sm:px-6 sm:py-14">
              <div className="mx-auto max-w-lg space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400 sm:h-14 sm:w-14">
                  <Sparkles className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
                <h2 className="font-serif text-xl font-bold text-amber-50 sm:text-3xl">
                  Tu estantería está lista para llenarse
                </h2>
                <p className="text-xs leading-relaxed text-stone-300 sm:text-sm">
                  Agregá tus juegos buscando en{" "}
                  <strong>BoardGameGeek</strong> (con portada completa, nota BGG,
                  jugadores, tiempo, dificultad y categorías), cargalos
                  manualmente mientras se aprueba tu token, o probá la estantería
                  con 6 clásicos de muestra.
                </p>

                <div className="flex flex-col items-stretch justify-center gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      settings.canEdit
                        ? setShowAddModal(true)
                        : setSettingsModalTab("settings")
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-xs font-bold text-stone-950 shadow-lg hover:bg-amber-400 sm:py-2.5"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    Agregar mi primer juego
                  </button>

                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedDemoGames}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200/25 bg-stone-900/70 px-4 py-3 text-xs font-semibold text-amber-100 hover:bg-stone-900 sm:py-2.5"
                  >
                    {seeding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-amber-400" />
                    )}
                    Cargar 6 clásicos de muestra
                  </button>

                  {!settings.hasBggToken && (
                    <button
                      type="button"
                      onClick={() => setSettingsModalTab("settings")}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 sm:py-2.5"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Pegar Token de BGG
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="wooden-plank w-full" />
          </div>
        ) : (
          <>
            <FilterBar
              filters={filters}
              onChange={setFilters}
              categories={allCategories}
              groupBy={groupBy}
              onGroupByChange={handleGroupByChange}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onPickRandom={() => setShowRandomModal(true)}
              totalCount={games.length}
              filteredCount={filteredGames.length}
            />

            {filteredGames.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-8 text-center sm:p-12">
                <p className="font-serif text-base font-semibold sm:text-lg">
                  Ningún juego coincide con los filtros actuales
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Probá ampliar el tiempo de juego, la cantidad de jugadores o
                  limpiar los filtros activos.
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                  className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950"
                >
                  Mostrar toda la estantería
                </button>
              </div>
            ) : (
              <BookshelfView
                games={filteredGames}
                groupBy={groupBy}
                viewMode={viewMode}
                onSelectGame={(g) => setSelectedGameId(g.id)}
                onQuickRate={settings.canEdit ? handleQuickRate : undefined}
              />
            )}
          </>
        )}
      </main>

      {/* Footer with BoardGameGeek Attribution */}
      <footer className="mx-auto mt-10 max-w-7xl px-4 text-center text-xs text-[var(--text-muted)] sm:mt-12 sm:px-6">
        <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-panel)]/70 px-4 py-1.5">
          <span>Ludoteca Personal (uso personal no comercial)</span>
          <span className="opacity-40">·</span>
          <a
            href="https://boardgamegeek.com"
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-amber-400 hover:underline"
          >
            Powered by BoardGameGeek
          </a>
        </div>
      </footer>

      {/* Mobile Floating Bottom Thumb Action Bar (< sm) */}
      <div
        className="fixed inset-x-3 bottom-3 z-30 flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 p-2 shadow-2xl backdrop-blur-md sm:hidden"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        {games.length > 0 && (
          <button
            type="button"
            onClick={() => setShowRandomModal(true)}
            disabled={filteredGames.length === 0}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-300 active:scale-[0.98] disabled:opacity-40"
          >
            <Dices className="h-4 w-4" />
            ¿Qué jugamos?
          </button>
        )}

        {settings.canEdit ? (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-stone-950 shadow active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Agregar juego
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setSettingsModalTab("settings")}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 py-2.5 text-xs font-bold text-amber-300 active:scale-[0.98]"
          >
            <Lock className="h-4 w-4" />
            Desbloquear
          </button>
        )}
      </div>

      {/* Game Detail & Manual Reader Modal */}
      {selectedGame && (
        <GameDetailModal
          game={selectedGame}
          canEdit={settings.canEdit}
          existingShelves={existingShelves}
          onClose={() => setSelectedGameId(null)}
          onUpdated={(updated) =>
            setGames((prev) =>
              prev.map((g) => (g.id === updated.id ? updated : g))
            )
          }
          onDeleted={(deletedId) =>
            setGames((prev) => prev.filter((g) => g.id !== deletedId))
          }
          onRequireUnlock={() => setSettingsModalTab("settings")}
        />
      )}

      {/* Add Game (BGG Search / Collection Import / Manual) */}
      {showAddModal && (
        <AddGameModal
          existingShelves={existingShelves}
          hasBggToken={settings.hasBggToken}
          onClose={() => setShowAddModal(false)}
          onGameAdded={(created) => setGames((prev) => [...prev, created])}
          onBulkImported={refreshAll}
          onOpenSettings={() => {
            setShowAddModal(false);
            setSettingsModalTab("settings");
          }}
        />
      )}

      {/* Random Game Dice Picker */}
      {showRandomModal && filteredGames.length > 0 && (
        <RandomPickerModal
          candidates={filteredGames}
          onClose={() => setShowRandomModal(false)}
          onSelectWinner={(winner) => setSelectedGameId(winner.id)}
        />
      )}

      {/* Settings, BGG Token, Backup & Statistics Modal */}
      {settingsModalTab && (
        <SettingsAndStatsModal
          settings={settings}
          games={games}
          initialTab={settingsModalTab}
          onClose={() => setSettingsModalTab(null)}
          onSettingsUpdated={refreshSettingsOnly}
          onGamesRestored={refreshAll}
        />
      )}
    </div>
  );
}
