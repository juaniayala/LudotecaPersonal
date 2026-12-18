"use client";

import { useState } from "react";
import {
  CheckSquare,
  DownloadCloud,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Square,
  Upload,
  X,
} from "lucide-react";
import type {
  BggSearchResult,
  BggThingDetails,
  Game,
  ManualStatus,
} from "@/db/types";
import {
  formatPlayers,
  formatPlaytime,
  getBggHexColor,
  getDifficultyInfo,
} from "@/lib/game-utils";
import { StarRating } from "./StarRating";

interface AddGameModalProps {
  existingShelves: string[];
  hasBggToken: boolean;
  onClose: () => void;
  onGameAdded: (game: Game) => void;
  onBulkImported: () => void;
  onOpenSettings: () => void;
}

type TabKey = "bgg" | "collection" | "manual";

interface CollectionPreviewItem {
  bggId: number;
  title: string;
  yearPublished: number | null;
  userRating: number | null;
  alreadyInLudoteca: boolean;
}

export function AddGameModal({
  existingShelves,
  hasBggToken,
  onClose,
  onGameAdded,
  onBulkImported,
  onOpenSettings,
}: AddGameModalProps) {
  const [tab, setTab] = useState<TabKey>(hasBggToken ? "bgg" : "bgg");
  const [error, setError] = useState<string | null>(null);

  // Tab 1: BGG Search & Preview
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<BggSearchResult[]>([]);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);
  const [preview, setPreview] = useState<BggThingDetails | null>(null);
  const [bggTitle, setBggTitle] = useState("");
  const [bggStars, setBggStars] = useState(0);
  const [bggShelf, setBggShelf] = useState("");
  const [bggManualStatus, setBggManualStatus] =
    useState<ManualStatus>("physical_only");
  const [bggManualUrl, setBggManualUrl] = useState("");
  const [bggPdfFile, setBggPdfFile] = useState<File | null>(null);
  const [bggNotes, setBggNotes] = useState("");
  const [savingBgg, setSavingBgg] = useState(false);

  // Tab 2: Import BGG User Collection
  const [bggUsername, setBggUsername] = useState("");
  const [loadingCollection, setLoadingCollection] = useState(false);
  const [collectionItems, setCollectionItems] = useState<
    CollectionPreviewItem[]
  >([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [importingCollection, setImportingCollection] = useState(false);

  // Tab 3: Manual Form
  const [manualForm, setManualForm] = useState({
    title: "",
    yearPublished: "",
    minPlayers: "2",
    maxPlayers: "4",
    bestPlayers: "",
    minPlaytime: "30",
    maxPlaytime: "60",
    weightDifficulty: "2.0",
    bggRating: "",
    personalRating: 0,
    shelfName: "",
    categoriesText: "",
    manualStatus: "physical_only" as ManualStatus,
    manualExternalUrl: "",
    coverUrl: "",
    notes: "",
    description: "",
  });
  const [manualCoverFile, setManualCoverFile] = useState<File | null>(null);
  const [manualPdfFile, setManualPdfFile] = useState<File | null>(null);
  const [savingManual, setSavingManual] = useState(false);

  async function handleSearchBgg(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    setError(null);
    setPreview(null);
    try {
      const res = await fetch(
        `/api/bgg/search?q=${encodeURIComponent(query.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error buscando en BGG");
      setResults(data.results || []);
      if ((data.results || []).length === 0) {
        setError("No se encontraron juegos con ese nombre en BoardGameGeek.");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSearching(false);
    }
  }

  async function handleSelectBggResult(item: BggSearchResult) {
    setLoadingDetailId(item.bggId);
    setError(null);
    try {
      const res = await fetch(`/api/bgg/thing/${item.bggId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error cargando ficha de BGG");
      const detail: BggThingDetails = data.game;
      setPreview(detail);
      // Prefer the matched search title (e.g. Spanish name) if it differs from English primary
      if (
        item.title &&
        item.title.toLowerCase() !== detail.title.toLowerCase()
      ) {
        setBggTitle(item.title);
      } else {
        const qNorm = query
          .trim()
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        const matchedAlt = (detail.alternateNames || []).find((alt) =>
          alt
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .includes(qNorm)
        );
        setBggTitle(matchedAlt || detail.title);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingDetailId(null);
    }
  }

  async function handleConfirmAddFromBgg() {
    if (!preview) return;
    setSavingBgg(true);
    setError(null);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bggId: preview.bggId,
          title: bggTitle.trim() || preview.title,
          yearPublished: preview.yearPublished,
          description: preview.description,
          coverBggUrl: preview.imageUrl || preview.thumbnailUrl,
          bggRating: preview.bggRating,
          bggBayesRating: preview.bggBayesRating,
          bggRank: preview.bggRank,
          personalRating: bggStars,
          minPlayers: preview.minPlayers,
          maxPlayers: preview.maxPlayers,
          bestPlayers: preview.bestPlayers,
          weightDifficulty: preview.weightDifficulty,
          minPlaytime: preview.minPlaytime,
          maxPlaytime: preview.maxPlaytime,
          categories: preview.categories,
          mechanics: preview.mechanics,
          shelfName: bggShelf.trim() || null,
          manualStatus: bggManualUrl.trim()
            ? "external_link"
            : bggManualStatus,
          manualExternalUrl: bggManualUrl.trim() || null,
          notes: bggNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar el juego");

      let finalGame: Game = data.game;

      if (bggPdfFile) {
        const fd = new FormData();
        fd.append("file", bggPdfFile);
        const pdfRes = await fetch(`/api/files/manuals/${finalGame.id}`, {
          method: "POST",
          body: fd,
        });
        if (pdfRes.ok) {
          const pdfData = await pdfRes.json();
          finalGame = pdfData.game;
        }
      }

      onGameAdded(finalGame);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingBgg(false);
    }
  }

  async function handleFetchCollection(e: React.FormEvent) {
    e.preventDefault();
    if (!bggUsername.trim()) return;
    setLoadingCollection(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/bgg/collection?username=${encodeURIComponent(bggUsername.trim())}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error consultando colección");
      const items: CollectionPreviewItem[] = data.items || [];
      setCollectionItems(items);
      setSelectedIds(
        new Set(
          items.filter((i) => !i.alreadyInLudoteca).map((i) => i.bggId)
        )
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoadingCollection(false);
    }
  }

  async function handleImportSelectedCollection() {
    const chosen = collectionItems.filter((i) => selectedIds.has(i.bggId));
    if (chosen.length === 0) return;
    setImportingCollection(true);
    setError(null);
    try {
      const res = await fetch("/api/bgg/collection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: chosen.map((c) => ({
            bggId: c.bggId,
            userRating: c.userRating,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error importando juegos");
      onBulkImported();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setImportingCollection(false);
    }
  }

  async function handleSaveManual(e: React.FormEvent) {
    e.preventDefault();
    if (!manualForm.title.trim()) return;
    setSavingManual(true);
    setError(null);
    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: manualForm.title.trim(),
          yearPublished: manualForm.yearPublished
            ? Number(manualForm.yearPublished)
            : null,
          minPlayers: Math.max(1, Number(manualForm.minPlayers) || 1),
          maxPlayers: Math.max(
            Number(manualForm.minPlayers) || 1,
            Number(manualForm.maxPlayers) || 1
          ),
          bestPlayers: manualForm.bestPlayers.trim() || null,
          minPlaytime: manualForm.minPlaytime
            ? Number(manualForm.minPlaytime)
            : null,
          maxPlaytime: manualForm.maxPlaytime
            ? Number(manualForm.maxPlaytime)
            : null,
          weightDifficulty: manualForm.weightDifficulty
            ? Number(manualForm.weightDifficulty)
            : null,
          bggRating: manualForm.bggRating
            ? Number(manualForm.bggRating)
            : null,
          personalRating: manualForm.personalRating,
          shelfName: manualForm.shelfName.trim() || null,
          categories: manualForm.categoriesText
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          manualStatus: manualForm.manualExternalUrl.trim()
            ? "external_link"
            : manualForm.manualStatus,
          manualExternalUrl: manualForm.manualExternalUrl.trim() || null,
          coverBggUrl: manualForm.coverUrl.trim() || null,
          notes: manualForm.notes.trim() || null,
          description: manualForm.description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo crear el juego");

      let finalGame: Game = data.game;

      if (manualCoverFile) {
        const fd = new FormData();
        fd.append("file", manualCoverFile);
        const covRes = await fetch(`/api/games/${finalGame.id}/cover`, {
          method: "POST",
          body: fd,
        });
        if (covRes.ok) {
          finalGame = (await covRes.json()).game;
        }
      }

      if (manualPdfFile) {
        const fd = new FormData();
        fd.append("file", manualPdfFile);
        const pdfRes = await fetch(`/api/files/manuals/${finalGame.id}`, {
          method: "POST",
          body: fd,
        });
        if (pdfRes.ok) {
          finalGame = (await pdfRes.json()).game;
        }
      }

      onGameAdded(finalGame);
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSavingManual(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet pill handle */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header + Tabs */}
        <div className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 px-4 pt-3 pb-3 backdrop-blur sm:px-5 sm:pt-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold sm:text-xl">
              Agregar a mi Ludoteca
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto sm:mt-3 sm:gap-2">
            {(
              [
                ["bgg", "Buscar en BGG"],
                ["collection", "Importar Usuario BGG"],
                ["manual", "Carga Manual"],
              ] as Array<[TabKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  setError(null);
                }}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  tab === key
                    ? "bg-amber-500 text-stone-950"
                    : "border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-white/5"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          {/* Missing BGG Token Friendly Notice */}
          {!hasBggToken && (tab === "bgg" || tab === "collection") && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs">
              <div className="flex items-start gap-2.5">
                <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div>
                  <p className="font-bold text-amber-300">
                    Token de BoardGameGeek pendiente de configurar
                  </p>
                  <p className="mt-0.5 text-[var(--text-secondary)]">
                    BGG requiere un Bearer Token gratuito para buscar o importar.
                    Podés pegarlo ahora en Ajustes o usar la pestaña Carga Manual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-stone-950 hover:bg-amber-400"
              >
                Configurar Token
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {/* TAB 1: BGG SEARCH */}
          {tab === "bgg" && (
            <div className="space-y-4">
              <form onSubmit={handleSearchBgg} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    placeholder="Escribí el nombre del juego (ej: Wingspan, Catan, Root, Azul...)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/20 py-2 pr-3 pl-9 text-base sm:text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || query.trim().length < 2}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {searching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  Buscar
                </button>
              </form>

              {/* Selected BGG Preview Card */}
              {preview ? (
                <div className="rounded-xl border border-amber-500/40 bg-black/20 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Vista previa desde BoardGameGeek
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreview(null)}
                      className="text-xs text-[var(--text-muted)] hover:underline"
                    >
                      ← Volver a resultados
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
                    <div className="flex justify-center">
                      {preview.imageUrl || preview.thumbnailUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={preview.imageUrl || preview.thumbnailUrl || ""}
                          alt={preview.title}
                          className="max-h-[200px] w-auto rounded object-contain shadow-lg"
                        />
                      ) : (
                        <div className="flex h-40 w-32 items-center justify-center rounded bg-stone-800 text-xs">
                          Sin imagen
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                            Nombre en tu ludoteca (podés editarlo o elegir otra edición)
                          </label>
                          <input
                            type="text"
                            value={bggTitle}
                            onChange={(e) => setBggTitle(e.target.value)}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-1.5 font-serif text-base font-bold text-[var(--text-primary)] focus:border-amber-500 focus:outline-none"
                          />
                          {preview.alternateNames &&
                            preview.alternateNames.length > 0 && (
                              <select
                                value=""
                                onChange={(e) => {
                                  if (e.target.value) setBggTitle(e.target.value);
                                }}
                                className="w-full rounded-lg border border-[var(--border-subtle)] bg-stone-900 px-2.5 py-1 text-[11px] text-amber-200"
                              >
                                <option value="">
                                  Elegir otro nombre / edición de BGG ({preview.alternateNames.length + 1})...
                                </option>
                                <option value={preview.title}>
                                  {preview.title} (Original BGG)
                                </option>
                                {preview.alternateNames.map((alt) => (
                                  <option key={alt} value={alt}>
                                    {alt}
                                  </option>
                                ))}
                              </select>
                            )}
                          <p className="text-xs text-[var(--text-muted)]">
                            {preview.title !== bggTitle && (
                              <span>Original: {preview.title} · </span>
                            )}
                            {preview.yearPublished || "Año s/d"} ·{" "}
                            {formatPlayers(
                              preview.minPlayers,
                              preview.maxPlayers
                            )}{" "}
                            jug. ·{" "}
                            {formatPlaytime(
                              preview.minPlaytime,
                              preview.maxPlaytime
                            )}{" "}
                            ·{" "}
                            {
                              getDifficultyInfo(preview.weightDifficulty)
                                .shortLabel
                            }
                          </p>
                        </div>
                        {preview.bggRating && (
                          <span
                            className="bgg-hexagon flex h-10 w-10 shrink-0 items-center justify-center text-xs font-extrabold text-white"
                            style={{
                              backgroundColor: getBggHexColor(
                                preview.bggRating
                              ),
                            }}
                          >
                            {preview.bggRating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      {preview.categories.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {preview.categories.map((c) => (
                            <span
                              key={c}
                              className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px]"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Personalization right before saving */}
                      <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                            Mi Ranking Personal
                          </label>
                          <StarRating
                            value={bggStars}
                            onChange={setBggStars}
                            showValue
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                            Estante (opcional)
                          </label>
                          <input
                            type="text"
                            list="add-shelves-list"
                            placeholder="Ej: Eurogames, Familiares..."
                            value={bggShelf}
                            onChange={(e) => setBggShelf(e.target.value)}
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                            Manual del juego
                          </label>
                          <select
                            value={bggManualStatus}
                            onChange={(e) =>
                              setBggManualStatus(e.target.value as ManualStatus)
                            }
                            className="w-full rounded-lg border border-[var(--border-subtle)] bg-stone-900 px-2.5 py-1.5 text-xs text-stone-100"
                          >
                            <option value="physical_only">
                              Manual físico en la caja
                            </option>
                            <option value="unavailable">Sin manual</option>
                            <option value="external_link">
                              Tengo enlace URL al manual
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                            Subir PDF del manual (opcional)
                          </label>
                          <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[var(--border-subtle)] px-2.5 py-1.5 text-xs hover:bg-white/5">
                            <Upload className="h-3.5 w-3.5 text-teal-400" />
                            <span className="truncate">
                              {bggPdfFile
                                ? bggPdfFile.name
                                : "Elegir archivo .pdf"}
                            </span>
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              onChange={(e) =>
                                setBggPdfFile(e.target.files?.[0] || null)
                              }
                            />
                          </label>
                        </div>
                      </div>

                      {bggManualStatus === "external_link" && !bggPdfFile && (
                        <input
                          type="url"
                          placeholder="https://.../manual.pdf"
                          value={bggManualUrl}
                          onChange={(e) => setBggManualUrl(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-2.5 py-1.5 text-xs"
                        />
                      )}

                      <input
                        type="text"
                        placeholder="Notas opcionales (ej: Incluye expansión, enfundado...)"
                        value={bggNotes}
                        onChange={(e) => setBggNotes(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-2.5 py-1.5 text-xs"
                      />

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={savingBgg}
                          onClick={handleConfirmAddFromBgg}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                        >
                          {savingBgg ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Plus className="h-4 w-4" />
                          )}
                          Guardar en mi estantería
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Search Results List */
                results.length > 0 && (
                  <div className="max-h-80 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-black/15">
                    {results.map((r) => (
                      <button
                        key={r.bggId}
                        type="button"
                        disabled={loadingDetailId !== null}
                        onClick={() => handleSelectBggResult(r)}
                        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-amber-500/10"
                      >
                        <div>
                          <span className="font-semibold">{r.title}</span>
                          {r.yearPublished && (
                            <span className="ml-2 text-xs text-[var(--text-muted)]">
                              ({r.yearPublished})
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-amber-400">
                          {loadingDetailId === r.bggId ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Seleccionar →"
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                )
              )}
            </div>
          )}

          {/* TAB 2: BGG USER COLLECTION IMPORT */}
          {tab === "collection" && (
            <div className="space-y-4">
              <p className="text-xs text-[var(--text-secondary)]">
                Si ya tenés juegos cargados en tu cuenta de BoardGameGeek
                marcados como <strong>Owned</strong>, podés importarlos todos
                con sus portadas completas y puntuaciones de una sola vez.
              </p>

              <form onSubmit={handleFetchCollection} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Tu nombre de usuario en BoardGameGeek"
                  value={bggUsername}
                  onChange={(e) => setBggUsername(e.target.value)}
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-black/20 px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={loadingCollection || !bggUsername.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {loadingCollection ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <DownloadCloud className="h-4 w-4" />
                  )}
                  Consultar colección
                </button>
              </form>

              {collectionItems.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span>
                      Encontrados:{" "}
                      <strong>{collectionItems.length} juegos</strong> (
                      {selectedIds.size} seleccionados para importar)
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds(
                            new Set(
                              collectionItems
                                .filter((i) => !i.alreadyInLudoteca)
                                .map((i) => i.bggId)
                            )
                          )
                        }
                        className="text-amber-400 hover:underline"
                      >
                        Marcar todos
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds(new Set())}
                        className="text-[var(--text-muted)] hover:underline"
                      >
                        Ninguno
                      </button>
                    </div>
                  </div>

                  <div className="max-h-64 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-black/15">
                    {collectionItems.map((item) => {
                      const checked = selectedIds.has(item.bggId);
                      return (
                        <button
                          key={item.bggId}
                          type="button"
                          disabled={item.alreadyInLudoteca}
                          onClick={() => {
                            const next = new Set(selectedIds);
                            if (checked) next.delete(item.bggId);
                            else next.add(item.bggId);
                            setSelectedIds(next);
                          }}
                          className="flex w-full items-center justify-between px-3.5 py-2 text-left text-xs hover:bg-white/5 disabled:opacity-50"
                        >
                          <div className="flex items-center gap-2.5">
                            {item.alreadyInLudoteca ? (
                              <CheckSquare className="h-4 w-4 text-emerald-500" />
                            ) : checked ? (
                              <CheckSquare className="h-4 w-4 text-amber-400" />
                            ) : (
                              <Square className="h-4 w-4 text-[var(--text-muted)]" />
                            )}
                            <span className="font-medium">{item.title}</span>
                            {item.yearPublished && (
                              <span className="text-[var(--text-muted)]">
                                ({item.yearPublished})
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {item.alreadyInLudoteca
                              ? "Ya en ludoteca"
                              : item.userRating
                                ? `Tu nota BGG: ${item.userRating}`
                                : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={importingCollection || selectedIds.size === 0}
                      onClick={handleImportSelectedCollection}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                    >
                      {importingCollection && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {importingCollection
                        ? "Descargando fichas y portadas..."
                        : `Importar ${selectedIds.size} juegos`}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MANUAL ENTRY */}
          {tab === "manual" && (
            <form onSubmit={handleSaveManual} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold">
                    Título del juego *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualForm.title}
                    onChange={(e) =>
                      setManualForm({ ...manualForm, title: e.target.value })
                    }
                    placeholder="Ej: El Grande, Truco, Prototipo..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Año</label>
                  <input
                    type="number"
                    value={manualForm.yearPublished}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        yearPublished: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Mín. jugadores
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={manualForm.minPlayers}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        minPlayers: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Máx. jugadores
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={manualForm.maxPlayers}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        maxPlayers: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Tiempo mín (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={manualForm.minPlaytime}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        minPlaytime: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Tiempo máx (min)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={manualForm.maxPlaytime}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        maxPlaytime: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Dificultad (1.0 a 5.0)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={manualForm.weightDifficulty}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        weightDifficulty: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Nota BGG (opcional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={10}
                    value={manualForm.bggRating}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        bggRating: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Mi Ranking de Estrellas
                  </label>
                  <div className="pt-1">
                    <StarRating
                      value={manualForm.personalRating}
                      onChange={(val) =>
                        setManualForm({ ...manualForm, personalRating: val })
                      }
                      showValue
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Categorías (separadas por coma)
                  </label>
                  <input
                    type="text"
                    placeholder="Estrategia, Cartas, Familiar..."
                    value={manualForm.categoriesText}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        categoriesText: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Estante personalizado
                  </label>
                  <input
                    type="text"
                    list="add-shelves-list"
                    placeholder="Ej: Estante Principal"
                    value={manualForm.shelfName}
                    onChange={(e) =>
                      setManualForm({
                        ...manualForm,
                        shelfName: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Imagen de portada completa
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-2 text-xs hover:bg-white/5">
                    <Upload className="h-4 w-4 text-amber-400" />
                    <span className="truncate">
                      {manualCoverFile
                        ? manualCoverFile.name
                        : "Subir imagen (JPG, PNG, WebP)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        setManualCoverFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Manual en PDF (opcional)
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[var(--border-subtle)] px-3 py-2 text-xs hover:bg-white/5">
                    <Upload className="h-4 w-4 text-teal-400" />
                    <span className="truncate">
                      {manualPdfFile
                        ? manualPdfFile.name
                        : "Subir reglamento (.pdf)"}
                    </span>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) =>
                        setManualPdfFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingManual}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {savingManual ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Agregar juego a la estantería
                </button>
              </div>
            </form>
          )}

          <datalist id="add-shelves-list">
            {existingShelves.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
      </div>
    </div>
  );
}
