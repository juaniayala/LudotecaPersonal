"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Dices,
  Filter,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import type {
  GroupByOption,
  ViewMode,
} from "@/components/shelf/BookshelfView";

export type SortOption =
  | "title-asc"
  | "bgg-desc"
  | "stars-desc"
  | "weight-asc"
  | "weight-desc"
  | "recent";

export interface FilterState {
  search: string;
  onlyAvailable: boolean;
  players: string; // "" | "1" | "2" | "3" | "4" | "5" | "6+"
  maxTime: string; // "" | "30" | "45" | "60" | "90" | "120+"
  difficulty: string; // "" | "1" | "2" | "3" | "4" | "5"
  category: string;
  minStars: string; // "" | "4" | "3" | "unrated"
  onlyWithManual: boolean;
  sortBy: SortOption;
}

export const DEFAULT_FILTERS: FilterState = {
  search: "",
  onlyAvailable: false,
  players: "",
  maxTime: "",
  difficulty: "",
  category: "",
  minStars: "",
  onlyWithManual: false,
  sortBy: "title-asc",
};

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  categories: string[];
  groupBy: GroupByOption;
  onGroupByChange: (g: GroupByOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (v: ViewMode) => void;
  onPickRandom: () => void;
  totalCount: number;
  filteredCount: number;
}

export function FilterBar({
  filters,
  onChange,
  categories,
  groupBy,
  onGroupByChange,
  viewMode,
  onViewModeChange,
  onPickRandom,
  totalCount,
  filteredCount,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);

  const extraFilterCount = [
    filters.difficulty !== "",
    filters.category !== "",
    filters.minStars !== "",
    filters.maxTime !== "" && filters.maxTime !== "30" && filters.maxTime !== "60",
  ].filter(Boolean).length;

  const hasActiveFilters =
    filters.search !== "" ||
    filters.onlyAvailable ||
    filters.players !== "" ||
    filters.maxTime !== "" ||
    filters.difficulty !== "" ||
    filters.category !== "" ||
    filters.minStars !== "" ||
    filters.onlyWithManual;

  return (
    <div className="mb-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 p-3 shadow-lg backdrop-blur sm:mb-7 sm:p-3.5">
      {/* Row 1: Search + Desktop Controls */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        {/* Search Input (text-base on mobile prevents iOS Safari auto-zoom) */}
        <div className="relative min-w-full flex-1 sm:min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            placeholder="Buscar juego, categoría o mecánica..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/15 py-2 pr-8 pl-9 text-base sm:text-sm focus:border-amber-500 focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: "" })}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Desktop Primary Filter Controls (hidden on mobile where swipeable chips shine) */}
        <button
          type="button"
          onClick={() =>
            onChange({ ...filters, onlyAvailable: !filters.onlyAvailable })
          }
          className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            filters.onlyAvailable
              ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
              : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/5"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Solo disponibles
        </button>

        <select
          value={filters.players}
          onChange={(e) => onChange({ ...filters, players: e.target.value })}
          aria-label="Filtrar por cantidad de jugadores"
          className="hidden sm:block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value="">Jugadores: Todos</option>
          <option value="1">1 jugador (Solitario)</option>
          <option value="2">Somos 2 jugadores</option>
          <option value="3">Somos 3 jugadores</option>
          <option value="4">Somos 4 jugadores</option>
          <option value="5">Somos 5 jugadores</option>
          <option value="6+">Somos 6 o más</option>
        </select>

        <select
          value={filters.maxTime}
          onChange={(e) => onChange({ ...filters, maxTime: e.target.value })}
          aria-label="Filtrar por duración"
          className="hidden md:block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value="">Tiempo: Cualquiera</option>
          <option value="30">Hasta 30 min (Filler)</option>
          <option value="45">Hasta 45 min</option>
          <option value="60">Hasta 60 min</option>
          <option value="90">Hasta 90 min</option>
          <option value="120+">Partida larga (90+ min)</option>
        </select>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            expanded || extraFilterCount > 0
              ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
              : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/5"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Más filtros
          {extraFilterCount > 0 && (
            <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-stone-950">
              {extraFilterCount}
            </span>
          )}
        </button>

        {/* Desktop Random Dice Button (on mobile, lives in floating thumb bar) */}
        <button
          type="button"
          onClick={onPickRandom}
          disabled={filteredCount === 0}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-amber-500/90 px-3.5 py-2 text-xs font-bold text-stone-950 shadow hover:bg-amber-400 disabled:opacity-40"
          title="Elegir un juego al azar entre los juegos filtrados"
        >
          <Dices className="h-4 w-4" />
          <span>¿Qué jugamos?</span>
        </button>
      </div>

      {/* Mobile One-Thumb Swipeable Quick Chips (< sm) */}
      <div className="no-scrollbar -mx-1 mt-2.5 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:hidden">
        <button
          type="button"
          onClick={() =>
            onChange({ ...filters, onlyAvailable: !filters.onlyAvailable })
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            filters.onlyAvailable
              ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
              : "border-[var(--border-subtle)] bg-black/10 text-[var(--text-secondary)]"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Disponibles
        </button>

        {(["2", "3", "4", "5", "6+"] as const).map((p) => {
          const active = filters.players === p;
          return (
            <button
              key={p}
              type="button"
              onClick={() =>
                onChange({ ...filters, players: active ? "" : p })
              }
              className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold ${
                active
                  ? "border-amber-500 bg-amber-500 text-stone-950"
                  : "border-[var(--border-subtle)] bg-black/10 text-[var(--text-secondary)]"
              }`}
            >
              <Users className="h-3 w-3" />
              {p} jug.
            </button>
          );
        })}

        {(
          [
            ["30", "≤ 30m"],
            ["60", "≤ 60m"],
          ] as const
        ).map(([val, lbl]) => {
          const active = filters.maxTime === val;
          return (
            <button
              key={val}
              type="button"
              onClick={() =>
                onChange({ ...filters, maxTime: active ? "" : val })
              }
              className={`shrink-0 rounded-full border px-2.5 py-1.5 text-xs font-semibold ${
                active
                  ? "border-amber-500 bg-amber-500 text-stone-950"
                  : "border-[var(--border-subtle)] bg-black/10 text-[var(--text-secondary)]"
              }`}
            >
              {lbl}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() =>
            onChange({ ...filters, onlyWithManual: !filters.onlyWithManual })
          }
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-semibold ${
            filters.onlyWithManual
              ? "border-teal-500/60 bg-teal-500/20 text-teal-300"
              : "border-[var(--border-subtle)] bg-black/10 text-[var(--text-secondary)]"
          }`}
        >
          <BookOpen className="h-3 w-3" />
          Manual
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            expanded || extraFilterCount > 0
              ? "border-amber-500/60 bg-amber-500/20 text-amber-300"
              : "border-[var(--border-subtle)] bg-black/10 text-[var(--text-secondary)]"
          }`}
        >
          <SlidersHorizontal className="h-3 w-3" />
          Filtros
          {extraFilterCount > 0 && ` (${extraFilterCount})`}
        </button>
      </div>

      {/* Expanded Secondary Filters Row */}
      {expanded && (
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2 md:grid-cols-5">
          <select
            value={filters.players}
            onChange={(e) => onChange({ ...filters, players: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs sm:hidden"
          >
            <option value="">Jugadores: Todos</option>
            <option value="1">1 jugador (Solitario)</option>
            <option value="2">Somos 2</option>
            <option value="3">Somos 3</option>
            <option value="4">Somos 4</option>
            <option value="5">Somos 5</option>
            <option value="6+">Somos 6+</option>
          </select>

          <select
            value={filters.maxTime}
            onChange={(e) => onChange({ ...filters, maxTime: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs md:hidden"
          >
            <option value="">Tiempo: Todos</option>
            <option value="30">Hasta 30 min</option>
            <option value="45">Hasta 45 min</option>
            <option value="60">Hasta 60 min</option>
            <option value="90">Hasta 90 min</option>
            <option value="120+">Más de 90 min</option>
          </select>

          <select
            value={filters.difficulty}
            onChange={(e) =>
              onChange({ ...filters, difficulty: e.target.value })
            }
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs"
          >
            <option value="">Dificultad: Todas</option>
            <option value="1">Ligero (&lt; 1.75)</option>
            <option value="2">Medio-Ligero</option>
            <option value="3">Medio</option>
            <option value="4">Medio-Pesado</option>
            <option value="5">Pesado (Experto)</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs"
          >
            <option value="">Categoría: Todas</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={filters.minStars}
            onChange={(e) => onChange({ ...filters, minStars: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs"
          >
            <option value="">Estrellas: Todas</option>
            <option value="4.5">4.5 ★ o más</option>
            <option value="4">4 ★ o más</option>
            <option value="3">3 ★ o más</option>
            <option value="unrated">Sin calificar</option>
          </select>

          <select
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as SortOption })
            }
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2.5 py-2 text-xs"
          >
            <option value="title-asc">Orden: A → Z</option>
            <option value="bgg-desc">Mayor nota BGG</option>
            <option value="stars-desc">Mis estrellas</option>
            <option value="weight-asc">Más ligeros</option>
            <option value="weight-desc">Más pesados</option>
            <option value="recent">Recién agregados</option>
          </select>

          <button
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                onlyWithManual: !filters.onlyWithManual,
              })
            }
            className={`hidden sm:inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
              filters.onlyWithManual
                ? "border-teal-500/60 bg-teal-500/20 text-teal-300"
                : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Con manual disponible
          </button>
        </div>
      )}

      {/* Bottom Status & Shelf Organization Row */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)] sm:text-xs">
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 shrink-0 text-amber-500/80" />
          <span>
            <strong className="text-[var(--text-primary)]">
              {filteredCount}
            </strong>
            /{totalCount} juegos
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-semibold text-amber-400 hover:bg-amber-500/10"
            >
              <RotateCcw className="h-3 w-3" />
              Limpiar
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {viewMode !== "list" && (
            <select
              value={groupBy}
              onChange={(e) =>
                onGroupByChange(e.target.value as GroupByOption)
              }
              aria-label="Agrupar estantes por"
              className="max-w-[138px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2 py-1 text-[11px] text-[var(--text-primary)] sm:max-w-none sm:text-xs"
            >
              <option value="none">Estantes continuos</option>
              <option value="shelf">Por Estante</option>
              <option value="category">Por Categoría</option>
              <option value="difficulty">Por Dificultad</option>
              <option value="stars">Por Estrellas</option>
              <option value="availability">Disponibilidad</option>
            </select>
          )}

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange("shelf-detailed")}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                viewMode === "shelf-detailed"
                  ? "bg-amber-500 text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
              title="Estantería con etiquetas bajo cada caja"
            >
              Estantes
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("shelf-pure")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                viewMode === "shelf-pure"
                  ? "bg-amber-500 text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
              title="Solo las cajas puras apoyadas en la madera"
            >
              <LayoutGrid className="h-3 w-3" />
              <span className="hidden xs:inline sm:inline">Cajas</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                viewMode === "list"
                  ? "bg-amber-500 text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
              title="Vista de lista compacta"
            >
              <List className="h-3 w-3" />
              <span className="hidden xs:inline sm:inline">Lista</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
