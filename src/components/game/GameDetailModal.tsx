"use client";

import { useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderOpen,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import type {
  AvailabilityStatus,
  CreateOrUpdateGameInput,
  Game,
  ManualStatus,
} from "@/db/types";
import {
  formatPlayers,
  formatPlaytime,
  getAvailabilityMeta,
  getBggHexColor,
  getManualMeta,
} from "@/lib/game-utils";
import { DifficultyMeter } from "./DifficultyMeter";
import { StarRating } from "./StarRating";

interface GameDetailModalProps {
  game: Game;
  canEdit: boolean;
  existingShelves: string[];
  onClose: () => void;
  onUpdated: (updated: Game) => void;
  onDeleted: (gameId: number) => void;
  onRequireUnlock: () => void;
}

export function GameDetailModal({
  game,
  canEdit,
  existingShelves,
  onClose,
  onUpdated,
  onDeleted,
  onRequireUnlock,
}: GameDetailModalProps) {
  const [busy, setBusy] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [readingPdf, setReadingPdf] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Loan inputs
  const [loanName, setLoanName] = useState(game.loanedTo || "");
  const [loanDate, setLoanDate] = useState(
    game.loanedAt || new Date().toISOString().slice(0, 10)
  );
  const [showLoanForm, setShowLoanForm] = useState(false);

  // External manual URL input
  const [manualUrlInput, setManualUrlInput] = useState(
    game.manualExternalUrl || ""
  );
  const [editingManualUrl, setEditingManualUrl] = useState(false);

  // Full edit state
  const [form, setForm] = useState({
    title: game.title,
    yearPublished: game.yearPublished ? String(game.yearPublished) : "",
    minPlayers: String(game.minPlayers),
    maxPlayers: String(game.maxPlayers),
    bestPlayers: game.bestPlayers || "",
    minPlaytime: game.minPlaytime ? String(game.minPlaytime) : "",
    maxPlaytime: game.maxPlaytime ? String(game.maxPlaytime) : "",
    weightDifficulty: game.weightDifficulty
      ? String(game.weightDifficulty)
      : "",
    bggRating: game.bggRating ? String(game.bggRating) : "",
    shelfName: game.shelfName || "",
    categoriesText: game.categories.join(", "),
    notes: game.notes || "",
    description: game.description || "",
  });

  const pdfInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const avail = getAvailabilityMeta(game.availabilityStatus, game.loanedTo);
  const manualMeta = getManualMeta(game.manualStatus);

  async function patchGame(patch: Partial<CreateOrUpdateGameInput>) {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${game.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.status === 401 && data.requiresPin) {
        onRequireUnlock();
        return;
      }
      if (!res.ok) throw new Error(data.error || "Error al guardar cambios");
      onUpdated(data.game);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncBgg() {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    setSyncing(true);
    setError(null);
    try {
      const res = await fetch(`/api/games/${game.id}/sync`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo sincronizar");
      onUpdated(data.game);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSyncing(false);
    }
  }

  async function handleUploadPdf(file: File) {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    setUploadingPdf(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/files/manuals/${game.id}`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error subiendo PDF");
      onUpdated(data.game);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleDeletePdf() {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    if (!confirm("¿Quitar el archivo PDF del manual guardado?")) return;
    setUploadingPdf(true);
    try {
      const res = await fetch(`/api/files/manuals/${game.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setReadingPdf(false);
        onUpdated(data.game);
      }
    } finally {
      setUploadingPdf(false);
    }
  }

  async function handleUploadCover(file: File) {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    setUploadingCover(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/games/${game.id}/cover`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error subiendo portada");
      onUpdated(data.game);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleSaveFullEdit(e: React.FormEvent) {
    e.preventDefault();
    await patchGame({
      title: form.title.trim() || game.title,
      yearPublished: form.yearPublished ? Number(form.yearPublished) : null,
      minPlayers: Math.max(1, Number(form.minPlayers) || 1),
      maxPlayers: Math.max(
        Number(form.minPlayers) || 1,
        Number(form.maxPlayers) || 1
      ),
      bestPlayers: form.bestPlayers.trim() || null,
      minPlaytime: form.minPlaytime ? Number(form.minPlaytime) : null,
      maxPlaytime: form.maxPlaytime ? Number(form.maxPlaytime) : null,
      weightDifficulty: form.weightDifficulty
        ? Math.min(5, Math.max(1, Number(form.weightDifficulty)))
        : null,
      bggRating: form.bggRating
        ? Math.min(10, Math.max(1, Number(form.bggRating)))
        : null,
      shelfName: form.shelfName.trim() || null,
      categories: form.categoriesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      notes: form.notes.trim() || null,
      description: form.description.trim(),
    });
    setEditing(false);
  }

  async function handleDeleteGame() {
    if (!canEdit) {
      onRequireUnlock();
      return;
    }
    if (
      !confirm(
        `¿Eliminar "${game.title}" de tu ludoteca? Esta acción no se puede deshacer.`
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/games/${game.id}`, { method: "DELETE" });
      if (res.ok) {
        onDeleted(game.id);
        onClose();
      }
    } finally {
      setBusy(false);
    }
  }

  // Embedded PDF Reader overlay
  if (readingPdf && game.manualPdfPath) {
    const pdfSrc = `/api/files/manuals/${game.id}`;
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-stone-950/95 backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-stone-100">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-teal-400" />
            <span className="font-semibold">Manual — {game.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`${pdfSrc}?download=1`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              Descargar PDF
            </a>
            <a
              href={pdfSrc}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Nueva pestaña
            </a>
            <button
              type="button"
              onClick={() => setReadingPdf(false)}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400"
            >
              Volver a la ficha
            </button>
          </div>
        </div>
        <iframe
          src={pdfSrc}
          title={`Manual de ${game.title}`}
          className="h-full w-full flex-1 bg-stone-900"
        />
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet pill handle */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Top Bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${avail.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${avail.dotColor}`} />
              {avail.label}
            </span>
            {game.shelfName && (
              <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5">
                Estante: {game.shelfName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {game.bggId && canEdit && (
              <button
                type="button"
                onClick={handleSyncBgg}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-amber-500/10 disabled:opacity-50"
                title="Actualizar puntuación, peso y portada desde BoardGameGeek"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Sincronizar BGG</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  editing
                    ? "border-amber-500 bg-amber-500/20 text-amber-300"
                    : "border-[var(--border-subtle)] hover:bg-amber-500/10"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{editing ? "Cancelar edición" : "Editar"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10 hover:text-[var(--text-primary)]"
              aria-label="Cerrar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-5 mt-4 rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        <div className="p-5 sm:p-6">
          {editing ? (
            /* FULL EDIT FORM */
            <form onSubmit={handleSaveFullEdit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Título del juego
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Año
                  </label>
                  <input
                    type="number"
                    value={form.yearPublished}
                    onChange={(e) =>
                      setForm({ ...form, yearPublished: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Mín. jugadores
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.minPlayers}
                    onChange={(e) =>
                      setForm({ ...form, minPlayers: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Máx. jugadores
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxPlayers}
                    onChange={(e) =>
                      setForm({ ...form, maxPlayers: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Ideal jugadores
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: 3, 4"
                    value={form.bestPlayers}
                    onChange={(e) =>
                      setForm({ ...form, bestPlayers: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Mín. minutos
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.minPlaytime}
                    onChange={(e) =>
                      setForm({ ...form, minPlaytime: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Máx. minutos
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.maxPlaytime}
                    onChange={(e) =>
                      setForm({ ...form, maxPlaytime: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Dificultad BGG (1.0 a 5.0)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    max={5}
                    value={form.weightDifficulty}
                    onChange={(e) =>
                      setForm({ ...form, weightDifficulty: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Puntuación BGG (1 a 10)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    max={10}
                    value={form.bggRating}
                    onChange={(e) =>
                      setForm({ ...form, bggRating: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                    Estante personalizado
                  </label>
                  <input
                    type="text"
                    list="existing-shelves-list"
                    placeholder="Ej: Eurogames, Party..."
                    value={form.shelfName}
                    onChange={(e) =>
                      setForm({ ...form, shelfName: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                  />
                  <datalist id="existing-shelves-list">
                    {existingShelves.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Categorías (separadas por coma)
                </label>
                <input
                  type="text"
                  value={form.categoriesText}
                  onChange={(e) =>
                    setForm({ ...form, categoriesText: e.target.value })
                  }
                  placeholder="Estrategia, Familiar, Juego de Cartas..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Notas personales (fundas, expansiones incluidas, estado...)
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  Descripción / Sinopsis
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleDeleteGame}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-900/50"
                >
                  <Trash2 className="h-4 w-4" />
                  Eliminar de la ludoteca
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-lg bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    Guardar cambios
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* MAIN GAME DETAIL SHEET */
            <div className="grid gap-6 md:grid-cols-[250px_1fr]">
              {/* Left Column: Full Cover + Cover Upload */}
              <div className="flex flex-col items-center">
                <div className="relative overflow-hidden rounded-lg border border-white/15 bg-stone-950/60 p-2 shadow-2xl">
                  {game.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={game.coverUrl}
                      alt={`Portada completa de ${game.title}`}
                      className="max-h-[210px] w-auto rounded object-contain sm:max-h-[320px]"
                    />
                  ) : (
                    <div className="flex h-[200px] w-[150px] items-center justify-center rounded bg-stone-800 p-4 text-center font-serif text-base font-bold text-amber-100 sm:h-[270px] sm:w-[200px] sm:text-lg">
                      {game.title}
                    </div>
                  )}
                </div>

                {canEdit && (
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <input
                      ref={coverInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadCover(f);
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-amber-500/10"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      {uploadingCover ? "Subiendo..." : "Cambiar portada"}
                    </button>
                  </div>
                )}

                {game.bggId && (
                  <a
                    href={`https://boardgamegeek.com/boardgame/${game.bggId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-amber-500 hover:underline"
                  >
                    Ficha oficial en BGG #{game.bggId}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {/* Right Column: Title, Ratings, Metrics, Availability & Manual */}
              <div className="space-y-5">
                {/* Title & Ratings Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h2 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                        {game.title}
                      </h2>
                      {game.yearPublished && (
                        <span className="text-sm font-medium text-[var(--text-muted)]">
                          ({game.yearPublished})
                        </span>
                      )}
                    </div>

                    {/* Personal Stars */}
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Mi Ranking:
                      </span>
                      <StarRating
                        value={game.personalRating}
                        size="md"
                        showValue
                        readOnly={!canEdit}
                        onChange={(nextVal) =>
                          patchGame({ personalRating: nextVal })
                        }
                      />
                    </div>
                  </div>

                  {/* BGG Score Hexagon Card */}
                  <div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-black/15 px-3.5 py-2">
                    <div
                      className="bgg-hexagon flex h-12 w-12 items-center justify-center text-base font-extrabold text-white shadow"
                      style={{
                        backgroundColor: getBggHexColor(game.bggRating),
                      }}
                    >
                      {game.bggRating ? game.bggRating.toFixed(1) : "—"}
                    </div>
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Nota BGG
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {game.bggRank
                          ? `Ranking global #${game.bggRank}`
                          : game.bggRating
                            ? `${game.bggRating.toFixed(2)} / 10`
                            : "Sin nota BGG"}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key Metrics Grid: Players, Time, Difficulty */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Users className="h-3.5 w-3.5 text-amber-500" />
                      Jugadores
                    </div>
                    <div className="mt-1 text-lg font-bold">
                      {formatPlayers(game.minPlayers, game.maxPlayers)}{" "}
                      <span className="text-sm font-normal text-[var(--text-secondary)]">
                        jugadores
                      </span>
                    </div>
                    {game.bestPlayers && (
                      <div className="mt-0.5 text-xs text-amber-400/90">
                        Mejor a: {game.bestPlayers} jug.
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      <Clock className="h-3.5 w-3.5 text-amber-500" />
                      Duración
                    </div>
                    <div className="mt-1 text-lg font-bold">
                      {formatPlaytime(game.minPlaytime, game.maxPlaytime)}
                    </div>
                    <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Tiempo estimado de partida
                    </div>
                  </div>

                  <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                    <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Dificultad (Peso)
                    </div>
                    <DifficultyMeter weight={game.weightDifficulty} />
                  </div>
                </div>

                {/* Categories & Mechanics */}
                {(game.categories.length > 0 || game.mechanics.length > 0) && (
                  <div className="space-y-2">
                    {game.categories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-semibold text-[var(--text-muted)]">
                          Categorías:
                        </span>
                        {game.categories.map((cat) => (
                          <span
                            key={cat}
                            className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-[var(--text-primary)]"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>
                    )}
                    {game.mechanics.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-semibold text-[var(--text-muted)]">
                          Mecánicas:
                        </span>
                        {game.mechanics.slice(0, 8).map((mec) => (
                          <span
                            key={mec}
                            className="rounded border border-[var(--border-subtle)] bg-black/15 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                          >
                            {mec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Availability & Loan Management Block */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Disponibilidad en Ludoteca
                      </div>
                      <div className="mt-0.5 text-sm">
                        Estado actual:{" "}
                        <span className="font-semibold">{avail.label}</span>
                        {game.availabilityStatus === "loaned" &&
                          game.loanedAt && (
                            <span className="ml-1.5 text-xs text-[var(--text-muted)]">
                              (desde {game.loanedAt})
                            </span>
                          )}
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex flex-wrap gap-1.5">
                        {game.availabilityStatus === "loaned" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setShowLoanForm(false);
                              patchGame({
                                availabilityStatus: "available",
                                loanedTo: null,
                                loanedAt: null,
                              });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Marcar devuelto
                          </button>
                        ) : (
                          <>
                            {(
                              [
                                ["available", "Disponible"],
                                ["playing", "En mesa"],
                                ["maintenance", "En revisión"],
                              ] as Array<[AvailabilityStatus, string]>
                            ).map(([st, lbl]) => (
                              <button
                                key={st}
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setShowLoanForm(false);
                                  patchGame({ availabilityStatus: st });
                                }}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                  game.availabilityStatus === st
                                    ? "border-amber-500 bg-amber-500/20 text-amber-300"
                                    : "border-[var(--border-subtle)] hover:bg-white/5"
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setShowLoanForm((v) => !v)}
                              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                            >
                              Registrar préstamo...
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {showLoanForm && canEdit && (
                    <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <div className="flex-1 min-w-[160px]">
                        <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                          ¿A quién se lo prestás?
                        </label>
                        <input
                          type="text"
                          placeholder="Nombre (ej: Ana, Martín...)"
                          value={loanName}
                          onChange={(e) => setLoanName(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-[var(--text-muted)]">
                          Fecha
                        </label>
                        <input
                          type="date"
                          value={loanDate}
                          onChange={(e) => setLoanDate(e.target.value)}
                          className="rounded-lg border border-[var(--border-subtle)] bg-black/25 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          patchGame({
                            availabilityStatus: "loaned",
                            loanedTo: loanName.trim() || null,
                            loanedAt: loanDate || null,
                          });
                          setShowLoanForm(false);
                        }}
                        className="rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-stone-950 hover:bg-amber-400"
                      >
                        Confirmar préstamo
                      </button>
                    </div>
                  )}
                </div>

                {/* Rulebook / Manual Management Block */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-teal-400" />
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                          Manual / Reglamento
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
                          {manualMeta.label}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {game.manualPdfPath && (
                        <>
                          {/* Mobile opens native browser PDF viewer (best pinch-to-zoom & multi-page on iOS/Android) */}
                          <a
                            href={`/api/files/manuals/${game.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 sm:hidden"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Abrir Manual PDF
                          </a>
                          {/* Tablet & Desktop opens embedded PDF reader modal */}
                          <button
                            type="button"
                            onClick={() => setReadingPdf(true)}
                            className="hidden items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-500 sm:inline-flex"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Leer Manual PDF
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={handleDeletePdf}
                              className="rounded-lg border border-rose-500/30 p-1.5 text-rose-300 hover:bg-rose-950/50"
                              title="Quitar PDF subido"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}

                      {!game.manualPdfPath && game.manualExternalUrl && (
                        <a
                          href={game.manualExternalUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Abrir manual online
                        </a>
                      )}

                      {canEdit && (
                        <>
                          <input
                            ref={pdfInputRef}
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUploadPdf(f);
                            }}
                          />
                          <button
                            type="button"
                            disabled={uploadingPdf}
                            onClick={() => pdfInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-white/5"
                          >
                            <Upload className="h-3.5 w-3.5" />
                            {uploadingPdf
                              ? "Subiendo..."
                              : game.manualPdfPath
                                ? "Reemplazar PDF"
                                : "Subir PDF"}
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingManualUrl((v) => !v)}
                            className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium hover:bg-white/5"
                          >
                            Enlace / Estado
                          </button>
                        </>
                      )}

                      {game.bggFilesUrl && (
                        <a
                          href={game.bggFilesUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs text-amber-400 hover:bg-amber-500/10"
                          title="Buscar reglamentos en español en la sección Files de BoardGameGeek"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          BGG Files
                        </a>
                      )}
                    </div>
                  </div>

                  {editingManualUrl && canEdit && (
                    <div className="mt-3 space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://.../reglamento.pdf (URL externa del manual)"
                          value={manualUrlInput}
                          onChange={(e) => setManualUrlInput(e.target.value)}
                          className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const clean = manualUrlInput.trim() || null;
                            patchGame({
                              manualExternalUrl: clean,
                              manualStatus: game.manualPdfPath
                                ? "pdf_local"
                                : clean
                                  ? "external_link"
                                  : "unavailable",
                            });
                            setEditingManualUrl(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-stone-950"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Guardar URL
                        </button>
                      </div>

                      {!game.manualPdfPath && !manualUrlInput.trim() && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-[var(--text-muted)]">
                            Sin archivo digital:
                          </span>
                          {(
                            [
                              ["physical_only", "Tengo el manual físico en caja"],
                              ["unavailable", "No tengo el manual"],
                            ] as Array<[ManualStatus, string]>
                          ).map(([st, lbl]) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => {
                                patchGame({ manualStatus: st });
                                setEditingManualUrl(false);
                              }}
                              className={`rounded border px-2 py-1 text-xs ${
                                game.manualStatus === st
                                  ? "border-amber-500 bg-amber-500/20 text-amber-300"
                                  : "border-[var(--border-subtle)]"
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Personal Notes */}
                {game.notes && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-[var(--text-secondary)]">
                    <span className="font-bold text-amber-400">Notas: </span>
                    {game.notes}
                  </div>
                )}

                {/* Game Description */}
                {game.description && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Descripción
                    </h3>
                    <p className="max-h-44 overflow-y-auto whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)] pr-1">
                      {game.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
