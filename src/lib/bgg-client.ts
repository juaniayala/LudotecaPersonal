import { XMLParser } from "fast-xml-parser";
import { getCachedBgg, getSetting, setCachedBgg } from "@/db";
import type { BggSearchResult, BggThingDetails } from "@/db/types";

const BGG_BASE_URL = "https://boardgamegeek.com/xmlapi2";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  parseAttributeValue: false,
  trimValues: true,
});

// Polite global throttle across BGG requests
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL_MS = 1600;

async function waitTurn() {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < MIN_REQUEST_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, MIN_REQUEST_INTERVAL_MS - elapsed));
  }
  lastRequestTime = Date.now();
}

export function getBggToken(): string {
  const dbToken = (getSetting("bgg_api_token") || "").trim();
  if (dbToken) return dbToken;
  return (process.env.BGG_API_TOKEN || "").trim();
}

export class BggApiError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 500, code = "BGG_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function toArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function decodeHtmlEntities(input: string): string {
  if (!input) return "";
  return input
    .replace(/&#10;/g, "\n")
    .replace(/&#13;/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const CATEGORY_TRANSLATIONS: Record<string, string> = {
  "Abstract Strategy": "Estrategia Abstracta",
  "Action / Dexterity": "Destreza / Acción",
  Adventure: "Aventura",
  "Age of Reason": " Siglo de las Luces",
  Ancient: "Antigüedad",
  Animals: "Animales",
  Arabian: "Mil y Una Noches",
  "Aviation / Flight": "Aviación",
  Bluffing: "Faroleo / Engaño",
  "Card Game": "Juego de Cartas",
  "Children's Game": "Infantil",
  "City Building": "Construcción de Ciudades",
  Civilization: "Civilización",
  "Collectible Components": "Coleccionable",
  "Comic Book / Strip": "Cómic",
  Deduction: "Deducción",
  Dice: "Dados",
  Economic: "Económico",
  Educational: "Educativo",
  Environmental: "Naturaleza / Ecología",
  "Expansion for Base-game": "Expansión",
  Exploration: "Exploración",
  Fantasy: "Fantasía",
  Farming: "Granja / Agricultura",
  Fighting: "Combate",
  Horror: "Terror",
  Humor: "Humor",
  "Industry / Manufacturing": "Industria",
  Mafia: "Mafia",
  Math: "Matemático",
  Medieval: "Medieval",
  Memory: "Memoria",
  Miniatures: "Miniaturas",
  "Modern Warfare": "Guerra Moderna",
  "Movies / TV / Radio theme": "Cine y TV",
  "Murder / Mystery": "Misterio / Crimen",
  Mythology: "Mitología",
  Nautical: "Náutico / Piratas",
  Negotiation: "Negociación",
  "Novel-based": "Literario",
  "Number": "Números",
  "Party Game": "Party / Fiesta",
  Pirates: "Piratas",
  Political: "Política",
  "Post-Napoleonic": "Post-Napoleónico",
  Prehistoric: "Prehistoria",
  "Print & Play": "Print & Play",
  Puzzle: "Rompecabezas / Puzle",
  Racing: "Carreras",
  "Real-time": "Tiempo Real",
  Religious: "Religión",
  Renaissance: "Renacimiento",
  "Science Fiction": "Ciencia Ficción",
  "Space Exploration": "Exploración Espacial",
  "Spies / Secret Agents": "Espías",
  Sports: "Deportes",
  "Territory Building": "Control de Territorio",
  Trains: "Trenes",
  Transportation: "Transporte",
  Travel: "Viaje",
  Trivia: "Trivia",
  "Video Game Theme": "Videojuegos",
  Wargame: "Wargame",
  "Word Game": "Palabras",
  Zombies: "Zombis",
};

const MECHANIC_TRANSLATIONS: Record<string, string> = {
  "Area Majority / Influence": "Mayorías / Influencia",
  "Auction / Bidding": "Subastas",
  "Cooperative Game": "Cooperativo",
  "Deck, Bag, and Pool Building": "Construcción de Mazo",
  "Dice Rolling": "Tirada de Dados",
  "Engine Building": "Construcción de Motor",
  "Grid Movement": "Movimiento en Cuadrícula",
  "Hand Management": "Gestión de Mano",
  "Hidden Roles": "Roles Ocultos",
  "Modular Board": "Tablero Modular",
  "Network and Route Building": "Rutas y Redes",
  "Open Drafting": "Draft Abierto",
  "Closed Drafting": "Draft Cerrado",
  "Pattern Building": "Construcción de Patrones",
  "Push Your Luck": "Forzar la Suerte",
  "Set Collection": "Colección de Sets",
  "Simultaneous Action Selection": "Acciones Simultáneas",
  "Solo / Solitaire Game": "Modo Solitario",
  "Storytelling": "Narrativo",
  "Take That": "Interacción Directa (Take That)",
  "Team-Based Game": "Por Equipos",
  "Tile Placement": "Colocación de Losetas",
  Trading: "Comercio / Intercambio",
  "Trick-taking": "Bazas",
  "Variable Player Powers": "Poderes Variables",
  "Worker Placement": "Colocación de Trabajadores",
};

function translateCategory(name: string): string {
  return (CATEGORY_TRANSLATIONS[name] || name).trim();
}

function translateMechanic(name: string): string {
  return (MECHANIC_TRANSLATIONS[name] || name).trim();
}

async function fetchBggXml(endpointPath: string, retries = 4): Promise<string> {
  const token = getBggToken();
  const url = `${BGG_BASE_URL}${endpointPath}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    await waitTurn();

    const headers: Record<string, string> = {
      Accept: "application/xml, text/xml, */*",
      "User-Agent": "LudotecaDigital/1.0",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    let res: Response;
    try {
      res = await fetch(url, {
        headers,
        cache: "no-store",
      });
    } catch (err) {
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      throw new BggApiError(
        `No se pudo conectar con BoardGameGeek: ${(err as Error).message}`,
        502,
        "BGG_NETWORK_ERROR"
      );
    }

    // 202 means BGG queued the request (common on /collection)
    if (res.status === 202 && attempt < retries) {
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }

    // 429 / 500 / 503 rate limiting or busy
    if (
      (res.status === 429 || res.status === 500 || res.status === 503) &&
      attempt < retries
    ) {
      await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
      continue;
    }

    if (res.status === 401 || res.status === 403) {
      throw new BggApiError(
        token
          ? "El token de BoardGameGeek fue rechazado (401/403). Verificá que sea válido en Ajustes."
          : "BoardGameGeek requiere un Bearer Token de aplicación. Configuralo en el botón Ajustes (arriba a la derecha) o en .env.local.",
        401,
        "BGG_TOKEN_REQUIRED"
      );
    }

    if (!res.ok) {
      throw new BggApiError(
        `BoardGameGeek respondió con estado HTTP ${res.status}.`,
        res.status,
        "BGG_HTTP_ERROR"
      );
    }

    return await res.text();
  }

  throw new BggApiError(
    "BoardGameGeek está procesando la solicitud, intentá de nuevo en unos segundos.",
    504,
    "BGG_TIMEOUT"
  );
}

export async function searchBggGames(query: string): Promise<BggSearchResult[]> {
  const clean = query.trim();
  if (!clean) return [];

  const cacheKey = `search:${clean.toLowerCase()}`;
  const cached = getCachedBgg<BggSearchResult[]>(cacheKey);
  if (cached) return cached;

  const xml = await fetchBggXml(
    `/search?query=${encodeURIComponent(clean)}&type=boardgame`
  );
  const parsed = xmlParser.parse(xml);
  const items = toArray<Record<string, unknown>>(parsed?.items?.item);

  const seen = new Set<number>();
  const results: BggSearchResult[] = [];

  for (const item of items) {
    const bggId = Number(item["@_id"]);
    if (!bggId || seen.has(bggId)) continue;
    seen.add(bggId);

    const names = toArray<Record<string, string>>(
      item.name as Record<string, string> | Array<Record<string, string>>
    );
    const primaryName =
      names.find((n) => n["@_type"] === "primary")?.["@_value"] ||
      names[0]?.["@_value"] ||
      "Sin título";

    const yearRaw = (item.yearpublished as Record<string, string> | undefined)?.[
      "@_value"
    ];
    const yearPublished = yearRaw ? Number(yearRaw) || null : null;

    results.push({
      bggId,
      title: decodeHtmlEntities(primaryName),
      yearPublished,
      type: String(item["@_type"] || "boardgame"),
    });
  }

  // Prioritize exact/prefix title matches first
  const lower = clean.toLowerCase();
  results.sort((a, b) => {
    const aExact = a.title.toLowerCase() === lower ? 1 : 0;
    const bExact = b.title.toLowerCase() === lower ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aStarts = a.title.toLowerCase().startsWith(lower) ? 1 : 0;
    const bStarts = b.title.toLowerCase().startsWith(lower) ? 1 : 0;
    if (aStarts !== bStarts) return bStarts - aStarts;

    return (b.yearPublished ?? 0) - (a.yearPublished ?? 0);
  });

  const limited = results.slice(0, 30);
  setCachedBgg(cacheKey, limited, 6 * 60 * 60 * 1000);
  return limited;
}

function extractBestPlayers(pollsRaw: unknown): string | null {
  const polls = toArray<Record<string, unknown>>(
    pollsRaw as Record<string, unknown> | Array<Record<string, unknown>>
  );
  const numPoll = polls.find((p) => p["@_name"] === "suggested_numplayers");
  if (!numPoll) return null;

  const groups = toArray<Record<string, unknown>>(
    numPoll.results as Record<string, unknown> | Array<Record<string, unknown>>
  );

  const bestCounts: string[] = [];
  let topScore = 0;
  let topCount: string | null = null;

  for (const grp of groups) {
    const numPlayers = String(grp["@_numplayers"] || "");
    if (!numPlayers || numPlayers.includes("+")) continue;

    const votes = toArray<Record<string, string>>(
      grp.result as Record<string, string> | Array<Record<string, string>>
    );
    const best = Number(
      votes.find((v) => v["@_value"] === "Best")?.["@_numvotes"] || 0
    );
    const rec = Number(
      votes.find((v) => v["@_value"] === "Recommended")?.["@_numvotes"] || 0
    );
    const notRec = Number(
      votes.find((v) => v["@_value"] === "Not Recommended")?.["@_numvotes"] || 0
    );
    const total = best + rec + notRec;
    if (total < 5) continue;

    if (best > topScore) {
      topScore = best;
      topCount = numPlayers;
    }
    if (best >= rec && best > notRec) {
      bestCounts.push(numPlayers);
    }
  }

  if (bestCounts.length > 0) {
    return bestCounts.join(", ");
  }
  return topCount;
}

export async function getBggThingDetails(
  bggId: number,
  forceRefresh = false
): Promise<BggThingDetails> {
  const list = await getBggMultipleThings([bggId], forceRefresh);
  if (!list[0]) {
    throw new BggApiError(
      `No se encontró el juego #${bggId} en BoardGameGeek.`,
      404,
      "BGG_NOT_FOUND"
    );
  }
  return list[0];
}

export async function getBggMultipleThings(
  bggIds: number[],
  forceRefresh = false
): Promise<BggThingDetails[]> {
  const uniqueIds = Array.from(new Set(bggIds.filter((n) => n > 0)));
  if (uniqueIds.length === 0) return [];

  const found: BggThingDetails[] = [];
  const missing: number[] = [];

  for (const id of uniqueIds) {
    if (!forceRefresh) {
      const cached = getCachedBgg<BggThingDetails>(`thing:v2:${id}`);
      if (cached) {
        found.push(cached);
        continue;
      }
    }
    missing.push(id);
  }

  // BGG allows batching up to 20 IDs in one /thing request
  const BATCH_SIZE = 20;
  for (let i = 0; i < missing.length; i += BATCH_SIZE) {
    const batch = missing.slice(i, i + BATCH_SIZE);
    const xml = await fetchBggXml(`/thing?id=${batch.join(",")}&stats=1`);
    const parsed = xmlParser.parse(xml);
    const items = toArray<Record<string, unknown>>(parsed?.items?.item);

    for (const item of items) {
      const id = Number(item["@_id"]);
      if (!id) continue;

      const names = toArray<Record<string, string>>(
        item.name as Record<string, string> | Array<Record<string, string>>
      );
      const primaryName =
        names.find((n) => n["@_type"] === "primary")?.["@_value"] ||
        names[0]?.["@_value"] ||
        `Juego #${id}`;
      const decodedPrimary = decodeHtmlEntities(primaryName);
      const alternateNames = Array.from(
        new Set(
          names
            .filter((n) => n["@_type"] === "alternate")
            .map((n) => decodeHtmlEntities(n["@_value"] || ""))
            .filter((n) => Boolean(n) && n !== decodedPrimary)
        )
      );

      const yearRaw = (
        item.yearpublished as Record<string, string> | undefined
      )?.["@_value"];
      const minPlayers =
        Number(
          (item.minplayers as Record<string, string> | undefined)?.["@_value"]
        ) || 1;
      const maxPlayers =
        Number(
          (item.maxplayers as Record<string, string> | undefined)?.["@_value"]
        ) || minPlayers;

      const playingTime =
        Number(
          (item.playingtime as Record<string, string> | undefined)?.["@_value"]
        ) || null;
      const minPlaytime =
        Number(
          (item.minplaytime as Record<string, string> | undefined)?.["@_value"]
        ) || playingTime;
      const maxPlaytime =
        Number(
          (item.maxplaytime as Record<string, string> | undefined)?.["@_value"]
        ) ||
        playingTime ||
        minPlaytime;

      const links = toArray<Record<string, string>>(
        item.link as Record<string, string> | Array<Record<string, string>>
      );
      const categories = links
        .filter((l) => l["@_type"] === "boardgamecategory")
        .map((l) => translateCategory(decodeHtmlEntities(l["@_value"] || "")))
        .filter(Boolean);

      const mechanics = links
        .filter((l) => l["@_type"] === "boardgamemechanic")
        .map((l) => translateMechanic(decodeHtmlEntities(l["@_value"] || "")))
        .filter(Boolean);

      const ratings = (
        item.statistics as Record<string, Record<string, unknown>> | undefined
      )?.ratings;

      const avgRaw = Number(
        (ratings?.average as Record<string, string> | undefined)?.["@_value"]
      );
      const bayesRaw = Number(
        (ratings?.bayesaverage as Record<string, string> | undefined)?.[
          "@_value"
        ]
      );
      const weightRaw = Number(
        (ratings?.averageweight as Record<string, string> | undefined)?.[
          "@_value"
        ]
      );

      const ranks = toArray<Record<string, string>>(
        (ratings?.ranks as Record<string, unknown> | undefined)?.rank as
          | Record<string, string>
          | Array<Record<string, string>>
      );
      const bgRankStr = ranks.find((r) => r["@_name"] === "boardgame")?.[
        "@_value"
      ];
      const bggRank =
        bgRankStr && /^\d+$/.test(bgRankStr) ? Number(bgRankStr) : null;

      const detail: BggThingDetails = {
        bggId: id,
        title: decodedPrimary,
        alternateNames,
        yearPublished: yearRaw ? Number(yearRaw) || null : null,
        description: decodeHtmlEntities(String(item.description || "")),
        imageUrl: item.image ? String(item.image).trim() : null,
        thumbnailUrl: item.thumbnail ? String(item.thumbnail).trim() : null,
        bggRating: avgRaw > 0 ? Math.round(avgRaw * 100) / 100 : null,
        bggBayesRating: bayesRaw > 0 ? Math.round(bayesRaw * 100) / 100 : null,
        bggRank,
        minPlayers,
        maxPlayers,
        bestPlayers: extractBestPlayers(item.poll),
        weightDifficulty:
          weightRaw > 0 ? Math.round(weightRaw * 100) / 100 : null,
        minPlaytime,
        maxPlaytime,
        categories,
        mechanics,
      };

      setCachedBgg(`thing:v2:${id}`, detail, 24 * 60 * 60 * 1000);
      found.push(detail);
    }
  }

  return found;
}

export interface BggCollectionItemSummary {
  bggId: number;
  title: string;
  yearPublished: number | null;
  userRating: number | null; // 1..10 in BGG -> convertible to 0.5..5 stars
}

export async function getBggUserCollection(
  username: string
): Promise<BggCollectionItemSummary[]> {
  const cleanUser = username.trim();
  if (!cleanUser) return [];

  const xml = await fetchBggXml(
    `/collection?username=${encodeURIComponent(
      cleanUser
    )}&own=1&stats=1&excludesubtype=boardgameexpansion`,
    5
  );
  const parsed = xmlParser.parse(xml);

  if (parsed?.errors?.error) {
    const errNode = toArray<Record<string, string>>(parsed.errors.error)[0];
    throw new BggApiError(
      errNode?.message || `Usuario "${cleanUser}" no encontrado en BGG.`,
      404,
      "BGG_USER_NOT_FOUND"
    );
  }

  const items = toArray<Record<string, unknown>>(parsed?.items?.item);
  const out: BggCollectionItemSummary[] = [];
  const seen = new Set<number>();

  for (const item of items) {
    const bggId = Number(item["@_objectid"]);
    if (!bggId || seen.has(bggId)) continue;
    seen.add(bggId);

    const nameVal =
      typeof item.name === "object" && item.name !== null
        ? (item.name as Record<string, string>)["#text"] ||
          (item.name as Record<string, string>)["@_value"] ||
          ""
        : String(item.name || "");

    const stats = item.stats as Record<string, unknown> | undefined;
    const ratingNode = stats?.rating as Record<string, string> | undefined;
    const rawUserRating = Number(ratingNode?.["@_value"]);
    const userRating =
      !Number.isNaN(rawUserRating) && rawUserRating > 0 ? rawUserRating : null;

    out.push({
      bggId,
      title: decodeHtmlEntities(nameVal) || `Juego #${bggId}`,
      yearPublished: item.yearpublished ? Number(item.yearpublished) || null : null,
      userRating,
    });
  }

  return out;
}
