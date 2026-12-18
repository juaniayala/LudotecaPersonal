"use client";

import { useState } from "react";
import {
  BarChart3,
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  Settings,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import type { Game } from "@/db/types";
import { getDifficultyInfo } from "@/lib/game-utils";

export interface PublicSettings {
  ludotecaName: string;
  ludotecaSubtitle: string;
  hasBggToken: boolean;
  maskedBggToken: string | null;
  pinRequired: boolean;
  canEdit: boolean;
  pinFromEnv: boolean;
  tokenFromEnv: boolean;
}

interface SettingsAndStatsModalProps {
  settings: PublicSettings;
  games: Game[];
  initialTab?: "settings" | "stats";
  onClose: () => void;
  onSettingsUpdated: () => void;
  onGamesRestored: () => void;
}

export function SettingsAndStatsModal({
  settings,
  games,
  initialTab = "settings",
  onClose,
  onSettingsUpdated,
  onGamesRestored,
}: SettingsAndStatsModalProps) {
  const [tab, setTab] = useState<"settings" | "stats">(initialTab);
  const [name, setName] = useState(settings.ludotecaName);
  const [subtitle, setSubtitle] = useState(settings.ludotecaSubtitle);
  const [bggToken, setBggToken] = useState("");
  const [newPin, setNewPin] = useState("");
  const [unlockPin, setUnlockPin] = useState("");
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "unlock", pin: unlockPin }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "PIN incorrecto");
      setUnlockPin("");
      setMessage("Edición desbloqueada en este navegador.");
      onSettingsUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleLock() {
    await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "lock" }),
    });
    onSettingsUpdated();
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const payload: Record<string, string> = {
        ludotecaName: name,
        ludotecaSubtitle: subtitle,
      };
      if (bggToken.trim()) {
        payload.bggApiToken = bggToken.trim();
      }
      if (newPin !== "") {
        payload.newPin = newPin.trim();
      }

      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo guardar");
      setBggToken("");
      setNewPin("");
      setMessage("Configuración guardada correctamente.");
      onSettingsUpdated();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleRestoreBackup(file: File) {
    setRestoring(true);
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await fetch("/api/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error importando respaldo");
      setMessage(
        `Respaldo importado: ${data.imported} juegos nuevos (${data.skipped} ya existían).`
      );
      onGamesRestored();
    } catch (err) {
      setError(`No se pudo restaurar el respaldo: ${(err as Error).message}`);
    } finally {
      setRestoring(false);
    }
  }

  // Stats Calculations
  const total = games.length;
  const availableCount = games.filter(
    (g) => g.availabilityStatus === "available"
  ).length;
  const loanedGames = games.filter((g) => g.availabilityStatus === "loaned");
  const withManualCount = games.filter(
    (g) => g.manualStatus !== "unavailable"
  ).length;
  const bggRated = games.filter((g) => g.bggRating && g.bggRating > 0);
  const avgBgg =
    bggRated.length > 0
      ? bggRated.reduce((acc, g) => acc + (g.bggRating || 0), 0) /
        bggRated.length
      : 0;
  const starRated = games.filter((g) => g.personalRating > 0);
  const avgStars =
    starRated.length > 0
      ? starRated.reduce((acc, g) => acc + g.personalRating, 0) /
        starRated.length
      : 0;

  const diffBuckets = [
    "Ligero",
    "Medio-Ligero",
    "Medio",
    "Medio-Pesado",
    "Pesado",
  ].map((lbl) => ({
    label: lbl,
    count: games.filter(
      (g) => getDifficultyInfo(g.weightDifficulty).shortLabel === lbl
    ).length,
  }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border border-[var(--border-subtle)] bg-[var(--bg-panel)] pb-[env(safe-area-inset-bottom)] text-[var(--text-primary)] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet pill handle */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-4">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto sm:gap-2">
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold sm:px-3 ${
                tab === "settings"
                  ? "bg-amber-500 text-stone-950"
                  : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              Ajustes y Token
            </button>
            <button
              type="button"
              onClick={() => setTab("stats")}
              className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold sm:px-3 ${
                tab === "stats"
                  ? "bg-amber-500 text-stone-950"
                  : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Estadísticas
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {message && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-4 py-2.5 text-xs text-emerald-200">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          {tab === "settings" ? (
            <>
              {/* PIN Unlock Section when locked */}
              {settings.pinRequired && !settings.canEdit && (
                <form
                  onSubmit={handleUnlock}
                  className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                    <Lock className="h-4 w-4" />
                    Ludoteca en modo solo lectura
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Ingresá tu PIN de administrador para habilitar agregar,
                    editar o prestar juegos desde este navegador.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      placeholder="PIN de edición"
                      value={unlockPin}
                      onChange={(e) => setUnlockPin(e.target.value)}
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-1.5 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-stone-950"
                    >
                      Desbloquear
                    </button>
                  </div>
                </form>
              )}

              {settings.canEdit && (
                <form onSubmit={handleSaveSettings} className="space-y-4">
                  {/* Personalization */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Nombre de tu Ludoteca
                      </label>
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">
                        Subtítulo
                      </label>
                      <input
                        type="text"
                        value={subtitle}
                        onChange={(e) => setSubtitle(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/20 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  {/* BGG Bearer Token Configuration */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
                        <KeyRound className="h-4 w-4" />
                        Token de BoardGameGeek (XML API2)
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          settings.hasBggToken
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {settings.hasBggToken
                          ? `Activo (${settings.maskedBggToken})`
                          : "Sin configurar"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)]">
                      Generá tu Access Token en{" "}
                      <a
                        href="https://boardgamegeek.com/applications"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-amber-400 hover:underline"
                      >
                        boardgamegeek.com/applications
                        <ExternalLink className="h-3 w-3" />
                      </a>{" "}
                      y pegalo abajo (se guarda de forma segura en la base SQLite
                      de tu servidor; también podés definir{" "}
                      <code>BGG_API_TOKEN</code> en <code>.env.local</code>).
                    </p>

                    <input
                      type="password"
                      placeholder={
                        settings.hasBggToken
                          ? "Pegá un nuevo token solo si querés reemplazar el actual..."
                          : "Pegá acá tu Access Token (Bearer) de BGG..."
                      }
                      value={bggToken}
                      onChange={(e) => setBggToken(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-2 text-xs"
                    />
                  </div>

                  {/* Cloudflare Tunnel PIN Protection */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        Protección con PIN (Ideal para Cloudflare Tunnel)
                      </div>
                      {settings.pinRequired && (
                        <button
                          type="button"
                          onClick={handleLock}
                          className="text-xs text-amber-400 hover:underline"
                        >
                          Bloquear sesión actual
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">
                      Si compartís la URL de tu ludoteca con amigos por
                      Cloudflare Tunnel, podés definir un PIN para que todos
                      vean qué juegos están disponibles, pero solo vos puedas
                      editar o cargar juegos.
                    </p>
                    {!settings.pinFromEnv ? (
                      <input
                        type="password"
                        placeholder={
                          settings.pinRequired
                            ? "Nuevo PIN (para cambiar el actual)"
                            : "Definir PIN opcional (ej: 2580)"
                        }
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-black/25 px-3 py-1.5 text-xs"
                      />
                    ) : (
                      <p className="text-xs text-emerald-400">
                        PIN definido mediante variable de entorno{" "}
                        <code>LUDOTECA_PIN</code>.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-stone-950 hover:bg-amber-400"
                    >
                      <Check className="h-4 w-4" />
                      Guardar configuración
                    </button>
                  </div>
                </form>
              )}

              {/* Backup & Restore */}
              <div className="border-t border-[var(--border-subtle)] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Copia de Seguridad (JSON)
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-2.5">
                  <a
                    href="/api/backup"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-white/5"
                  >
                    <Download className="h-4 w-4 text-amber-400" />
                    Exportar colección (.json)
                  </a>

                  {settings.canEdit && (
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold hover:bg-white/5">
                      <Upload className="h-4 w-4 text-teal-400" />
                      <span>
                        {restoring
                          ? "Restaurando..."
                          : "Importar respaldo (.json)"}
                      </span>
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleRestoreBackup(f);
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* STATS & ACTIVE LOANS TAB */
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Total Juegos
                  </div>
                  <div className="mt-1 text-2xl font-bold">{total}</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Disponibles Hoy
                  </div>
                  <div className="mt-1 text-2xl font-bold text-emerald-400">
                    {availableCount}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Promedio BGG
                  </div>
                  <div className="mt-1 text-2xl font-bold text-amber-400">
                    {avgBgg > 0 ? avgBgg.toFixed(2) : "—"}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    Con Manual ({avgStars > 0 ? `★ ${avgStars.toFixed(1)}` : "S/C"})
                  </div>
                  <div className="mt-1 text-2xl font-bold text-teal-400">
                    {withManualCount}
                  </div>
                </div>
              </div>

              {/* Difficulty Breakdown */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Distribución por Dificultad
                </h3>
                {diffBuckets.map((b) => {
                  const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
                  return (
                    <div key={b.label} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span>{b.label}</span>
                        <span className="text-[var(--text-muted)]">
                          {b.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-stone-700/35">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Active Loans List */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-black/15 p-4 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Juegos Prestados Actualmente ({loanedGames.length})
                </h3>
                {loanedGames.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No tenés ningún juego prestado en este momento. ¡Toda la
                    colección está en casa!
                  </p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                    {loanedGames.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-center justify-between py-2"
                      >
                        <span className="font-semibold">{g.title}</span>
                        <span className="text-amber-300">
                          Prestado a{" "}
                          <strong>{g.loanedTo || "sin nombre"}</strong>
                          {g.loanedAt ? ` (${g.loanedAt})` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
