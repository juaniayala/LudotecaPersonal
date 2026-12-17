import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  AvailabilityStatus,
  CreateOrUpdateGameInput,
  Game,
  ManualStatus,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "ludoteca.db");

declare global {
  // eslint-disable-next-line no-var
  var __ludotecaDb: DatabaseSync | undefined;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bgg_id INTEGER UNIQUE,
      title TEXT NOT NULL,
      year_published INTEGER,
      description TEXT NOT NULL DEFAULT '',
      cover_local_path TEXT,
      cover_bgg_url TEXT,
      bgg_rating REAL,
      bgg_bayes_rating REAL,
      bgg_rank INTEGER,
      personal_rating REAL NOT NULL DEFAULT 0,
      min_players INTEGER NOT NULL DEFAULT 1,
      max_players INTEGER NOT NULL DEFAULT 4,
      best_players TEXT,
      weight_difficulty REAL,
      min_playtime INTEGER,
      max_playtime INTEGER,
      availability_status TEXT NOT NULL DEFAULT 'available',
      loaned_to TEXT,
      loaned_at TEXT,
      manual_status TEXT NOT NULL DEFAULT 'unavailable',
      manual_pdf_path TEXT,
      manual_external_url TEXT,
      shelf_name TEXT,
      notes TEXT,
      mechanics_json TEXT NOT NULL DEFAULT '[]',
      bgg_synced_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE
    );

    CREATE TABLE IF NOT EXISTS game_categories (
      game_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      PRIMARY KEY (game_id, category_id),
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bgg_cache (
      cache_key TEXT PRIMARY KEY,
      payload_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_games_availability ON games(availability_status);
    CREATE INDEX IF NOT EXISTS idx_games_title ON games(title);
  `);
}

export function getDb(): DatabaseSync {
  if (!global.__ludotecaDb) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const db = new DatabaseSync(DB_PATH);
    initSchema(db);
    global.__ludotecaDb = db;
  }
  return global.__ludotecaDb;
}

interface RawGameRow {
  id: number;
  bgg_id: number | null;
  title: string;
  year_published: number | null;
  description: string;
  cover_local_path: string | null;
  cover_bgg_url: string | null;
  bgg_rating: number | null;
  bgg_bayes_rating: number | null;
  bgg_rank: number | null;
  personal_rating: number;
  min_players: number;
  max_players: number;
  best_players: string | null;
  weight_difficulty: number | null;
  min_playtime: number | null;
  max_playtime: number | null;
  availability_status: string;
  loaned_to: string | null;
  loaned_at: string | null;
  manual_status: string;
  manual_pdf_path: string | null;
  manual_external_url: string | null;
  shelf_name: string | null;
  notes: string | null;
  mechanics_json: string;
  bgg_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

function hydrateGame(row: RawGameRow, categories: string[]): Game {
  const coverUrl = row.cover_local_path
    ? `/api/files/covers/${encodeURIComponent(row.cover_local_path)}`
    : row.cover_bgg_url || null;

  let manualUrl: string | null = null;
  if (row.manual_pdf_path) {
    manualUrl = `/api/files/manuals/${row.id}`;
  } else if (row.manual_external_url) {
    manualUrl = row.manual_external_url;
  }

  let mechanics: string[] = [];
  try {
    mechanics = JSON.parse(row.mechanics_json || "[]");
  } catch {
    mechanics = [];
  }

  // Reconcile effective manual status if files/urls exist
  let manualStatus = row.manual_status as ManualStatus;
  if (row.manual_pdf_path) {
    manualStatus = "pdf_local";
  } else if (row.manual_external_url && manualStatus === "unavailable") {
    manualStatus = "external_link";
  }

  return {
    id: row.id,
    bggId: row.bgg_id,
    title: row.title,
    yearPublished: row.year_published,
    description: row.description,
    coverLocalPath: row.cover_local_path,
    coverBggUrl: row.cover_bgg_url,
    coverUrl,
    bggRating: row.bgg_rating,
    bggBayesRating: row.bgg_bayes_rating,
    bggRank: row.bgg_rank,
    personalRating: row.personal_rating ?? 0,
    minPlayers: row.min_players,
    maxPlayers: row.max_players,
    bestPlayers: row.best_players,
    weightDifficulty: row.weight_difficulty,
    minPlaytime: row.min_playtime,
    maxPlaytime: row.max_playtime,
    availabilityStatus: row.availability_status as AvailabilityStatus,
    loanedTo: row.loaned_to,
    loanedAt: row.loaned_at,
    manualStatus,
    manualPdfPath: row.manual_pdf_path,
    manualExternalUrl: row.manual_external_url,
    manualUrl,
    bggFilesUrl: row.bgg_id
      ? `https://boardgamegeek.com/boardgame/${row.bgg_id}/files`
      : null,
    shelfName: row.shelf_name,
    notes: row.notes,
    categories,
    mechanics,
    bggSyncedAt: row.bgg_synced_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getCategoriesMap(db: DatabaseSync): Map<number, string[]> {
  const rows = db
    .prepare(
      `SELECT gc.game_id, c.name
       FROM game_categories gc
       JOIN categories c ON c.id = gc.category_id
       ORDER BY c.name ASC`
    )
    .all() as unknown as Array<{ game_id: number; name: string }>;

  const map = new Map<number, string[]>();
  for (const r of rows) {
    const arr = map.get(r.game_id) ?? [];
    arr.push(r.name);
    map.set(r.game_id, arr);
  }
  return map;
}

function setGameCategories(
  db: DatabaseSync,
  gameId: number,
  categories: string[]
) {
  db.prepare("DELETE FROM game_categories WHERE game_id = ?").run(gameId);

  const insertCat = db.prepare(
    "INSERT OR IGNORE INTO categories (name) VALUES (?)"
  );
  const selectCat = db.prepare("SELECT id FROM categories WHERE name = ?");
  const linkCat = db.prepare(
    "INSERT OR IGNORE INTO game_categories (game_id, category_id) VALUES (?, ?)"
  );

  const clean = Array.from(
    new Set(categories.map((c) => c.trim()).filter(Boolean))
  );

  for (const name of clean) {
    insertCat.run(name);
    const cat = selectCat.get(name) as { id: number } | undefined;
    if (cat) {
      linkCat.run(gameId, cat.id);
    }
  }
}

export function listGames(): Game[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM games ORDER BY title COLLATE NOCASE ASC")
    .all() as unknown as RawGameRow[];
  const catMap = getCategoriesMap(db);
  return rows.map((row) => hydrateGame(row, catMap.get(row.id) ?? []));
}

export function getGameById(id: number): Game | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM games WHERE id = ?")
    .get(id) as unknown as RawGameRow | undefined;
  if (!row) return null;

  const cats = db
    .prepare(
      `SELECT c.name FROM game_categories gc
       JOIN categories c ON c.id = gc.category_id
       WHERE gc.game_id = ?
       ORDER BY c.name ASC`
    )
    .all(id) as unknown as Array<{ name: string }>;

  return hydrateGame(
    row,
    cats.map((c) => c.name)
  );
}

export function getGameByBggId(bggId: number): Game | null {
  const db = getDb();
  const row = db
    .prepare("SELECT id FROM games WHERE bgg_id = ?")
    .get(bggId) as { id: number } | undefined;
  if (!row) return null;
  return getGameById(row.id);
}

export function createGame(input: CreateOrUpdateGameInput): Game {
  const db = getDb();
  const now = new Date().toISOString();

  const manualStatus: ManualStatus = input.manualPdfPath
    ? "pdf_local"
    : input.manualExternalUrl
      ? "external_link"
      : input.manualStatus ?? "unavailable";

  const stmt = db.prepare(`
    INSERT INTO games (
      bgg_id, title, year_published, description,
      cover_local_path, cover_bgg_url,
      bgg_rating, bgg_bayes_rating, bgg_rank,
      personal_rating, min_players, max_players, best_players,
      weight_difficulty, min_playtime, max_playtime,
      availability_status, loaned_to, loaned_at,
      manual_status, manual_pdf_path, manual_external_url,
      shelf_name, notes, mechanics_json, bgg_synced_at,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?,
      ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?
    )
  `);

  db.exec("BEGIN");
  try {
    const res = stmt.run(
      input.bggId ?? null,
      input.title.trim(),
      input.yearPublished ?? null,
      input.description ?? "",
      input.coverLocalPath ?? null,
      input.coverBggUrl ?? null,
      input.bggRating ?? null,
      input.bggBayesRating ?? null,
      input.bggRank ?? null,
      input.personalRating ?? 0,
      input.minPlayers ?? 1,
      input.maxPlayers ?? Math.max(input.minPlayers ?? 1, 4),
      input.bestPlayers ?? null,
      input.weightDifficulty ?? null,
      input.minPlaytime ?? null,
      input.maxPlaytime ?? null,
      input.availabilityStatus ?? "available",
      input.availabilityStatus === "loaned" ? input.loanedTo ?? null : null,
      input.availabilityStatus === "loaned"
        ? input.loanedAt ?? now.slice(0, 10)
        : null,
      manualStatus,
      input.manualPdfPath ?? null,
      input.manualExternalUrl ?? null,
      input.shelfName?.trim() || null,
      input.notes ?? null,
      JSON.stringify(input.mechanics ?? []),
      input.bggSyncedAt ?? null,
      now,
      now
    );

    const gameId = Number(res.lastInsertRowid);
    if (input.categories) {
      setGameCategories(db, gameId, input.categories);
    }
    db.exec("COMMIT");
    return getGameById(gameId)!;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function updateGame(
  id: number,
  patch: Partial<CreateOrUpdateGameInput>
): Game | null {
  const existing = getGameById(id);
  if (!existing) return null;

  const db = getDb();
  const now = new Date().toISOString();

  const nextAvailability =
    patch.availabilityStatus ?? existing.availabilityStatus;
  const nextLoanedTo =
    nextAvailability === "loaned"
      ? patch.loanedTo !== undefined
        ? patch.loanedTo
        : existing.loanedTo
      : null;
  const nextLoanedAt =
    nextAvailability === "loaned"
      ? patch.loanedAt !== undefined
        ? patch.loanedAt
        : existing.loanedAt ?? now.slice(0, 10)
      : null;

  const nextManualPdf =
    patch.manualPdfPath !== undefined
      ? patch.manualPdfPath
      : existing.manualPdfPath;
  const nextManualUrl =
    patch.manualExternalUrl !== undefined
      ? patch.manualExternalUrl
      : existing.manualExternalUrl;

  let nextManualStatus = patch.manualStatus ?? existing.manualStatus;
  if (nextManualPdf) {
    nextManualStatus = "pdf_local";
  } else if (nextManualUrl && nextManualStatus === "unavailable") {
    nextManualStatus = "external_link";
  } else if (
    !nextManualPdf &&
    !nextManualUrl &&
    (nextManualStatus === "pdf_local" || nextManualStatus === "external_link")
  ) {
    nextManualStatus = "unavailable";
  }

  db.exec("BEGIN");
  try {
    db.prepare(
      `UPDATE games SET
        bgg_id = ?,
        title = ?,
        year_published = ?,
        description = ?,
        cover_local_path = ?,
        cover_bgg_url = ?,
        bgg_rating = ?,
        bgg_bayes_rating = ?,
        bgg_rank = ?,
        personal_rating = ?,
        min_players = ?,
        max_players = ?,
        best_players = ?,
        weight_difficulty = ?,
        min_playtime = ?,
        max_playtime = ?,
        availability_status = ?,
        loaned_to = ?,
        loaned_at = ?,
        manual_status = ?,
        manual_pdf_path = ?,
        manual_external_url = ?,
        shelf_name = ?,
        notes = ?,
        mechanics_json = ?,
        bgg_synced_at = ?,
        updated_at = ?
      WHERE id = ?`
    ).run(
      patch.bggId !== undefined ? patch.bggId : existing.bggId,
      patch.title !== undefined ? patch.title.trim() : existing.title,
      patch.yearPublished !== undefined
        ? patch.yearPublished
        : existing.yearPublished,
      patch.description !== undefined
        ? patch.description
        : existing.description,
      patch.coverLocalPath !== undefined
        ? patch.coverLocalPath
        : existing.coverLocalPath,
      patch.coverBggUrl !== undefined
        ? patch.coverBggUrl
        : existing.coverBggUrl,
      patch.bggRating !== undefined ? patch.bggRating : existing.bggRating,
      patch.bggBayesRating !== undefined
        ? patch.bggBayesRating
        : existing.bggBayesRating,
      patch.bggRank !== undefined ? patch.bggRank : existing.bggRank,
      patch.personalRating !== undefined
        ? patch.personalRating
        : existing.personalRating,
      patch.minPlayers !== undefined ? patch.minPlayers : existing.minPlayers,
      patch.maxPlayers !== undefined ? patch.maxPlayers : existing.maxPlayers,
      patch.bestPlayers !== undefined
        ? patch.bestPlayers
        : existing.bestPlayers,
      patch.weightDifficulty !== undefined
        ? patch.weightDifficulty
        : existing.weightDifficulty,
      patch.minPlaytime !== undefined
        ? patch.minPlaytime
        : existing.minPlaytime,
      patch.maxPlaytime !== undefined
        ? patch.maxPlaytime
        : existing.maxPlaytime,
      nextAvailability,
      nextLoanedTo,
      nextLoanedAt,
      nextManualStatus,
      nextManualPdf,
      nextManualUrl,
      patch.shelfName !== undefined
        ? patch.shelfName?.trim() || null
        : existing.shelfName,
      patch.notes !== undefined ? patch.notes : existing.notes,
      JSON.stringify(
        patch.mechanics !== undefined ? patch.mechanics : existing.mechanics
      ),
      patch.bggSyncedAt !== undefined
        ? patch.bggSyncedAt
        : existing.bggSyncedAt,
      now,
      id
    );

    if (patch.categories !== undefined) {
      setGameCategories(db, id, patch.categories);
    }

    // Cleanup orphan categories
    db.exec(
      "DELETE FROM categories WHERE id NOT IN (SELECT DISTINCT category_id FROM game_categories)"
    );

    db.exec("COMMIT");
    return getGameById(id);
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function deleteGame(id: number): Game | null {
  const existing = getGameById(id);
  if (!existing) return null;
  const db = getDb();
  db.prepare("DELETE FROM games WHERE id = ?").run(id);
  db.exec(
    "DELETE FROM categories WHERE id NOT IN (SELECT DISTINCT category_id FROM game_categories)"
  );
  return existing;
}

export function getSetting(key: string): string | null {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM settings WHERE key = ?")
    .get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setSetting(key: string, value: string): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  ).run(key, value);
}

export function getCachedBgg<T>(cacheKey: string): T | null {
  const db = getDb();
  const row = db
    .prepare("SELECT payload_json, expires_at FROM bgg_cache WHERE cache_key = ?")
    .get(cacheKey) as { payload_json: string; expires_at: number } | undefined;
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    db.prepare("DELETE FROM bgg_cache WHERE cache_key = ?").run(cacheKey);
    return null;
  }
  try {
    return JSON.parse(row.payload_json) as T;
  } catch {
    return null;
  }
}

export function setCachedBgg(
  cacheKey: string,
  payload: unknown,
  ttlMs: number
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO bgg_cache (cache_key, payload_json, expires_at)
     VALUES (?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       payload_json = excluded.payload_json,
       expires_at = excluded.expires_at`
  ).run(cacheKey, JSON.stringify(payload), Date.now() + ttlMs);
}
