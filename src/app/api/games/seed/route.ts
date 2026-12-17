import { NextRequest, NextResponse } from "next/server";
import { createGame, getGameByBggId } from "@/db";
import type { CreateOrUpdateGameInput } from "@/db/types";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import { getBggMultipleThings, getBggToken } from "@/lib/bgg-client";
import { downloadAndCacheCover, saveRawCoverSvg } from "@/lib/storage";

interface DemoSpec extends CreateOrUpdateGameInput {
  palette: [string, string, string];
  tagline: string;
  emblem: string;
  aspect?: "square" | "tall" | "compact";
}

function buildArtisticCoverSvg(spec: DemoSpec): string {
  const [bg1, bg2, accent] = spec.palette;
  const width = spec.aspect === "compact" ? 340 : 400;
  const height = spec.aspect === "tall" ? 520 : spec.aspect === "compact" ? 440 : 400;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}" />
      <stop offset="100%" stop-color="${bg2}" />
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="55%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.34" />
      <stop offset="100%" stop-color="${bg2}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)" />
  <rect width="${width}" height="${height}" fill="url(#glow)" />
  <rect x="14" y="14" width="${width - 28}" height="${height - 28}" rx="8" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="2" />
  <rect x="22" y="22" width="${width - 44}" height="${height - 44}" rx="4" fill="none" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1" />
  <circle cx="${width / 2}" cy="${Math.round(height * 0.42)}" r="${Math.round(width * 0.23)}" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-opacity="0.55" stroke-width="2" />
  <text x="${width / 2}" y="${Math.round(height * 0.45)}" text-anchor="middle" font-size="56" fill="#fff8eb">${spec.emblem}</text>
  <text x="${width / 2}" y="58" text-anchor="middle" font-family="Georgia, serif" font-size="11" letter-spacing="3" fill="${accent}" opacity="0.95">EDICIÓN CLÁSICA</text>
  <text x="${width / 2}" y="${height - 82}" text-anchor="middle" font-family="Georgia, serif" font-weight="bold" font-size="${
    spec.title.length > 13 ? 25 : 31
  }" fill="#fffdf9" letter-spacing="1">${spec.title.toUpperCase()}</text>
  <text x="${width / 2}" y="${height - 54}" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#f3e6d3" opacity="0.85">${spec.tagline}</text>
  <text x="${width / 2}" y="${height - 30}" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="1.5" fill="${accent}" opacity="0.9">${spec.minPlayers}–${spec.maxPlayers} JUGADORES · ${spec.maxPlaytime} MIN</text>
</svg>`;
}

const DEMO_GAMES: DemoSpec[] = [
  {
    bggId: 266192,
    title: "Wingspan",
    yearPublished: 2019,
    description:
      "Un juego competitivo de construcción de motores sobre aves para investigadores, observadores y ornitólogos. Atraé las mejores aves a tu reserva natural.",
    bggRating: 8.05,
    bggRank: 29,
    personalRating: 5,
    minPlayers: 1,
    maxPlayers: 5,
    bestPlayers: "3",
    weightDifficulty: 2.47,
    minPlaytime: 40,
    maxPlaytime: 70,
    availabilityStatus: "available",
    manualStatus: "physical_only",
    shelfName: "Eurogames & Estrategia",
    categories: ["Animales", "Juego de Cartas", "Naturaleza / Ecología"],
    mechanics: ["Construcción de Motor", "Gestión de Mano", "Tirada de Dados"],
    palette: ["#274c4b", "#172d30", "#e6c387"],
    tagline: "Reserva natural & motores de cartas",
    emblem: "🪶",
    aspect: "square",
  },
  {
    bggId: 230802,
    title: "Azul",
    yearPublished: 2017,
    description:
      "Como artesano de azulejos portugueses, embellecé las paredes del Palacio Real de Évora seleccionando estratégicamente las piezas de las fábricas.",
    bggRating: 7.74,
    bggRank: 84,
    personalRating: 4.5,
    minPlayers: 2,
    maxPlayers: 4,
    bestPlayers: "2",
    weightDifficulty: 1.77,
    minPlaytime: 30,
    maxPlaytime: 45,
    availabilityStatus: "available",
    manualStatus: "physical_only",
    shelfName: "Familiares & Abstractos",
    categories: ["Estrategia Abstracta", "Rompecabezas / Puzle"],
    mechanics: ["Draft Abierto", "Construcción de Patrones", "Colocación de Losetas"],
    palette: ["#1e4e79", "#0f2942", "#f4b942"],
    tagline: "Mosaicos del Palacio Real de Évora",
    emblem: "💠",
    aspect: "square",
  },
  {
    bggId: 13,
    title: "CATAN",
    yearPublished: 1995,
    description:
      "Comerciá madera, trigo, ladrillo, oveja y mineral para construir caminos, pueblos y ciudades en la isla de Catán.",
    bggRating: 7.09,
    bggRank: 550,
    personalRating: 4,
    minPlayers: 3,
    maxPlayers: 4,
    bestPlayers: "4",
    weightDifficulty: 2.29,
    minPlaytime: 60,
    maxPlaytime: 120,
    availabilityStatus: "loaned",
    loanedTo: "Martín",
    loanedAt: new Date().toISOString().slice(0, 10),
    manualStatus: "physical_only",
    shelfName: "Familiares & Abstractos",
    categories: ["Económico", "Negociación"],
    mechanics: ["Comercio / Intercambio", "Tirada de Dados", "Tablero Modular"],
    palette: ["#8c2d19", "#4f160b", "#f4c95d"],
    tagline: "Comercio, rutas y colonización",
    emblem: "🌾",
    aspect: "tall",
  },
  {
    bggId: 173346,
    title: "7 Wonders Duel",
    yearPublished: 2015,
    description:
      "Liderá una civilización de la Antigüedad en un duelo tenso de ciencia, supremacía militar o gloria civil diseñado exclusivamente para 2 jugadores.",
    bggRating: 8.08,
    bggRank: 21,
    personalRating: 5,
    minPlayers: 2,
    maxPlayers: 2,
    bestPlayers: "2",
    weightDifficulty: 2.23,
    minPlaytime: 30,
    maxPlaytime: 30,
    availabilityStatus: "available",
    manualStatus: "physical_only",
    shelfName: "Duelos (2 Jugadores)",
    categories: ["Antigüedad", "Juego de Cartas", "Civilización"],
    mechanics: ["Draft Abierto", "Colección de Sets"],
    palette: ["#5a3522", "#2b170e", "#e8b960"],
    tagline: "El duelo definitivo de civilizaciones",
    emblem: "🏛️",
    aspect: "compact",
  },
  {
    bggId: 822,
    title: "Carcassonne",
    yearPublished: 2000,
    description:
      "Colocá losetas del sur de Francia medieval y desplegá tus seguidores como caballeros, monjes, bandidos y campesinos.",
    bggRating: 7.41,
    bggRank: 235,
    personalRating: 4,
    minPlayers: 2,
    maxPlayers: 5,
    bestPlayers: "2",
    weightDifficulty: 1.89,
    minPlaytime: 30,
    maxPlaytime: 45,
    availabilityStatus: "available",
    manualStatus: "physical_only",
    shelfName: "Familiares & Abstractos",
    categories: ["Medieval", "Control de Territorio"],
    mechanics: ["Colocación de Losetas", "Mayorías / Influencia"],
    palette: ["#27426b", "#15233b", "#e3be68"],
    tagline: "Ciudades amuralladas y caminos",
    emblem: "🏰",
    aspect: "tall",
  },
  {
    bggId: 39856,
    title: "Dixit",
    yearPublished: 2008,
    description:
      "Un juego de imaginación e intuición con cartas ilustradas oníricas donde tu pista no debe ser ni demasiado obvia ni imposible de adivinar.",
    bggRating: 7.25,
    bggRank: 345,
    personalRating: 4.5,
    minPlayers: 3,
    maxPlayers: 8,
    bestPlayers: "5, 6",
    weightDifficulty: 1.2,
    minPlaytime: 30,
    maxPlaytime: 30,
    availabilityStatus: "available",
    manualStatus: "physical_only",
    shelfName: "Party & Reuniones",
    categories: ["Party / Fiesta", "Juego de Cartas", "Humor"],
    mechanics: ["Narrativo", "Acciones Simultáneas"],
    palette: ["#4a2c5e", "#241333", "#f0b67f"],
    tagline: "Imaginación en cada ilustración",
    emblem: "🌙",
    aspect: "tall",
  },
];

export async function POST(req: NextRequest) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  let realCoversMap = new Map<number, string>();

  // If user already configured a BGG token, try fetching real BGG covers automatically!
  if (getBggToken()) {
    try {
      const things = await getBggMultipleThings(
        DEMO_GAMES.map((g) => g.bggId!).filter(Boolean)
      );
      for (const t of things) {
        if (t.imageUrl) {
          realCoversMap.set(t.bggId, t.imageUrl);
        }
      }
    } catch {
      // Fallback to artistic SVG covers if BGG token isn't active yet
    }
  }

  let added = 0;
  for (const spec of DEMO_GAMES) {
    if (spec.bggId && getGameByBggId(spec.bggId)) continue;

    let coverLocalPath: string | null = null;
    const realUrl = spec.bggId ? realCoversMap.get(spec.bggId) : undefined;
    if (realUrl) {
      coverLocalPath = await downloadAndCacheCover(
        realUrl,
        `bgg-${spec.bggId}`
      );
    }
    if (!coverLocalPath) {
      const svg = buildArtisticCoverSvg(spec);
      coverLocalPath = saveRawCoverSvg(svg, `demo-${spec.bggId}`);
    }

    createGame({
      ...spec,
      coverLocalPath,
      coverBggUrl: realUrl ?? null,
      notes: "Juego de ejemplo — podés editarlo, sincronizar su portada real con BGG o eliminarlo.",
    });
    added++;
  }

  return NextResponse.json({ added });
}
