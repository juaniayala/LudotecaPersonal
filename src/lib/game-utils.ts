import type { AvailabilityStatus, Game, ManualStatus } from "@/db/types";

export interface DifficultyInfo {
  label: string;
  shortLabel: string;
  level: 1 | 2 | 3 | 4 | 5;
  colorClass: string;
  barColor: string;
  textColor: string;
}

export function getDifficultyInfo(weight: number | null): DifficultyInfo {
  if (!weight || weight <= 0) {
    return {
      label: "Sin clasificar",
      shortLabel: "S/D",
      level: 1,
      colorClass: "bg-stone-500/20 text-stone-300 border-stone-500/30",
      barColor: "bg-stone-400",
      textColor: "text-stone-400",
    };
  }
  if (weight < 1.75) {
    return {
      label: "Ligero (Familiar / Party)",
      shortLabel: "Ligero",
      level: 1,
      colorClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
      barColor: "bg-emerald-500",
      textColor: "text-emerald-400",
    };
  }
  if (weight < 2.4) {
    return {
      label: "Medio-Ligero",
      shortLabel: "Medio-Ligero",
      level: 2,
      colorClass: "bg-lime-500/20 text-lime-300 border-lime-500/40",
      barColor: "bg-lime-500",
      textColor: "text-lime-400",
    };
  }
  if (weight < 3.15) {
    return {
      label: "Medio",
      shortLabel: "Medio",
      level: 3,
      colorClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
      barColor: "bg-amber-500",
      textColor: "text-amber-400",
    };
  }
  if (weight < 3.85) {
    return {
      label: "Medio-Pesado",
      shortLabel: "Medio-Pesado",
      level: 4,
      colorClass: "bg-orange-500/20 text-orange-300 border-orange-500/40",
      barColor: "bg-orange-500",
      textColor: "text-orange-400",
    };
  }
  return {
    label: "Pesado (Experto)",
    shortLabel: "Pesado",
    level: 5,
    colorClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    barColor: "bg-rose-500",
    textColor: "text-rose-400",
  };
}

export function getBggHexColor(rating: number | null): string {
  if (!rating || rating <= 0) return "#57534e";
  if (rating >= 8.0) return "#15803d"; // deep emerald
  if (rating >= 7.5) return "#0f766e"; // rich teal
  if (rating >= 7.0) return "#1d4ed8"; // royal blue
  if (rating >= 6.0) return "#6d28d9"; // violet
  return "#b45309"; // amber
}

export function formatPlayers(min: number, max: number): string {
  if (!min && !max) return "?";
  if (min === max || !max) return `${min}`;
  return `${min}–${max}`;
}

export function formatPlaytime(
  min: number | null,
  max: number | null
): string {
  if (!min && !max) return "—";
  if (min && max && min !== max) return `${min}–${max} min`;
  return `${max || min} min`;
}

export function getAvailabilityMeta(
  status: AvailabilityStatus,
  loanedTo?: string | null
) {
  switch (status) {
    case "available":
      return {
        label: "Disponible",
        shortLabel: "Disponible",
        dotColor: "bg-emerald-400",
        badgeClass:
          "bg-emerald-950/85 text-emerald-300 border-emerald-500/40",
        isReadyToPlay: true,
      };
    case "loaned":
      return {
        label: loanedTo ? `Prestado a ${loanedTo}` : "Prestado",
        shortLabel: loanedTo ? `Prestado (${loanedTo})` : "Prestado",
        dotColor: "bg-amber-400",
        badgeClass: "bg-amber-950/90 text-amber-200 border-amber-500/50",
        isReadyToPlay: false,
      };
    case "playing":
      return {
        label: "En mesa ahora",
        shortLabel: "En mesa",
        dotColor: "bg-sky-400",
        badgeClass: "bg-sky-950/90 text-sky-200 border-sky-500/50",
        isReadyToPlay: true,
      };
    case "maintenance":
      return {
        label: "En revisión / Falta pieza",
        shortLabel: "En revisión",
        dotColor: "bg-rose-400",
        badgeClass: "bg-rose-950/90 text-rose-200 border-rose-500/50",
        isReadyToPlay: false,
      };
    case "wishlist":
      return {
        label: "Lista de deseos",
        shortLabel: "Deseado",
        dotColor: "bg-purple-400",
        badgeClass: "bg-purple-950/90 text-purple-200 border-purple-500/50",
        isReadyToPlay: false,
      };
  }
}

export function getManualMeta(status: ManualStatus) {
  switch (status) {
    case "pdf_local":
      return {
        label: "Manual PDF disponible",
        shortLabel: "PDF",
        available: true,
        badgeClass: "bg-teal-950/85 text-teal-200 border-teal-500/40",
      };
    case "external_link":
      return {
        label: "Manual online (enlace)",
        shortLabel: "Web",
        available: true,
        badgeClass: "bg-sky-950/85 text-sky-200 border-sky-500/40",
      };
    case "physical_only":
      return {
        label: "Manual físico en caja",
        shortLabel: "Físico",
        available: true,
        badgeClass: "bg-stone-800/85 text-stone-200 border-stone-500/40",
      };
    case "unavailable":
    default:
      return {
        label: "Sin manual registrado",
        shortLabel: "Sin manual",
        available: false,
        badgeClass: "bg-stone-900/70 text-stone-400 border-stone-700/40",
      };
  }
}

export function hasManualAvailable(game: Game): boolean {
  return (
    game.manualStatus === "pdf_local" ||
    game.manualStatus === "external_link" ||
    game.manualStatus === "physical_only"
  );
}
