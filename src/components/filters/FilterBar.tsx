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
    <div className="mb-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 p-3.5 shadow-lg backdrop-blur">
      {/* Primary Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search Input */}
        <div className="relative min-w-[210px] flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Buscar juego, categoría o mecánica..."
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/15 py-2 pr-3 pl-9 text-xs sm:text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>

        {/* 1-Click Available Toggle */}
        <button
          type="button"
          onClick={() =>
            onChange({ ...filters, onlyAvailable: !filters.onlyAvailable })
          }
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
            filters.onlyAvailable
              ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
              : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/5"
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Solo disponibles
        </button>

        {/* Quick Player Count Selector ("Somos X") */}
        <select
          value={filters.players}
          onChange={(e) => onChange({ ...filters, players: e.target.value })}
          aria-label="Filtrar por cantidad de jugadores"
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value="">Jugadores: Todos</option>
          <option value="1">1 jugador (Solitario)</option>
          <option value="2">Somos 2 jugadores</option>
          <option value="3">Somos 3 jugadores</option>
          <option value="4">Somos 4 jugadores</option>
          <option value="5">Somos 5 jugadores</option>
          <option value="6+">Somos 6 o más</option>
        </select>

        {/* Quick Max Playtime */}
        <select
          value={filters.maxTime}
          onChange={(e) => onChange({ ...filters, maxTime: e.target.value })}
          aria-label="Filtrar por duración"
          className="hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] md:block"
        >
          <option value="">Tiempo: Cualquiera</option>
          <option value="30">Hasta 30 min (Filler)</option>
          <option value="45">Hasta 45 min</option>
          <option value="60">Hasta 60 min</option>
          <option value="90">Hasta 90 min</option>
          <option value="120+">Partida larga (90+ min)</option>
        </select>

        {/* Expand More Filters */}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
            expanded
              ? "border-amber-500/60 bg-amber-500/15 text-amber-300"
              : "border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/5"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Más filtros
        </button>

        {/* Random Game Picker Dice */}
        <button
          type="button"
          onClick={onPickRandom}
          disabled={filteredCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/90 px-3.5 py-2 text-xs font-bold text-stone-950 shadow hover:bg-amber-400 disabled:opacity-40"
          title="Elegir un juego al azar entre los juegos filtrados"
        >
          <Dices className="h-4 w-4" />
          <span className="hidden sm:inline">¿Qué jugamos?</span>
        </button>
      </div>

      {/* Expanded Secondary Filters Row */}
      {expanded && (
        <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2 md:grid-cols-5">
          <select
            value={filters.maxTime}
            onChange={(e) => onChange({ ...filters, maxTime: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-1.5 text-xs md:hidden"
          >
            <option value="">Tiempo: Cualquiera</option>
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
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-1.5 text-xs"
          >
            <option value="">Dificultad: Todas</option>
            <option value="1">Ligero (&lt; 1.75)</option>
            <option value="2">Medio-Ligero (1.75 – 2.4)</option>
            <option value="3">Medio (2.4 – 3.15)</option>
            <option value="4">Medio-Pesado (3.15 – 3.85)</option>
            <option value="5">Pesado (3.85+)</option>
          </select>

          <select
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-1.5 text-xs"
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
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-1.5 text-xs"
          >
            <option value="">Mis estrellas: Todas</option>
            <option value="4.5">4.5 ★ o más (Favoritos)</option>
            <option value="4">4 ★ o más</option>
            <option value="3">3 ★ o más</option>
            <option value="unrated">Pendientes de calificar</option>
          </select>

          <select
            value={filters.sortBy}
            onChange={(e) =>
              onChange({ ...filters, sortBy: e.target.value as SortOption })
            }
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-3 py-1.5 text-xs"
          >
            <option value="title-asc">Orden: A → Z</option>
            <option value="bgg-desc">Orden: Mayor nota BGG</option>
            <option value="stars-desc">Orden: Mis estrellas</option>
            <option value="weight-asc">Orden: Más ligeros primero</option>
            <option value="weight-desc">Orden: Más pesados primero</option>
            <option value="recent">Orden: Recién agregados</option>
          </select>

          <button
            type="button"
            onClick={() =>
              onChange({
                ...filters,
                onlyWithManual: !filters.onlyWithManual,
              })
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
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
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-amber-500/80" />
          <span>
            Mostrando <strong className="text-[var(--text-primary)]">{filteredCount}</strong> de{" "}
            {totalCount} juegos
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-amber-400 hover:bg-amber-500/10"
            >
              <RotateCcw className="h-3 w-3" />
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {viewMode !== "list" && (
            <div className="flex items-center gap-1.5">
              <span className="hidden sm:inline">Estantes:</span>
              <select
                value={groupBy}
                onChange={(e) =>
                  onGroupByChange(e.target.value as GroupByOption)
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel-elevated)] px-2 py-1 text-xs text-[var(--text-primary)]"
              >
                <option value="none">Continuos</option>
                <option value="shelf">Por Estante personalizado</option>
                <option value="category">Por Categoría</option>
                <option value="difficulty">Por Dificultad</option>
                <option value="stars">Por Mis Estrellas</option>
                <option value="availability">Por Disponibilidad</option>
              </select>
            </div>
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
              Cajas
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold ${
                viewMode === "list"
                  ? "bg-amber-500 text-stone-950"
                  : "text-[var(--text-secondary)]"
              }`}
              title="Vista de tabla compacta"
            >
              <List className="h-3 w-3" />
              Lista
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
