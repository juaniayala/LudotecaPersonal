import { NextRequest, NextResponse } from "next/server";
import { createGame, getGameByBggId } from "@/db";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import {
  BggApiError,
  getBggMultipleThings,
  getBggUserCollection,
} from "@/lib/bgg-client";
import { downloadAndCacheCover } from "@/lib/storage";

// GET /api/bgg/collection?username=... -> Preview user's BGG collection
export async function GET(req: NextRequest) {
  const username = req.nextUrl.searchParams.get("username") || "";
  if (!username.trim()) {
    return NextResponse.json(
      { error: "Ingresá un nombre de usuario de BoardGameGeek." },
      { status: 400 }
    );
  }

  try {
    const items = await getBggUserCollection(username);
    const enriched = items.map((item) => ({
      ...item,
      alreadyInLudoteca: Boolean(getGameByBggId(item.bggId)),
    }));
    return NextResponse.json({ items: enriched, total: enriched.length });
  } catch (err) {
    if (err instanceof BggApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "No se pudo consultar la colección en BGG." },
      { status: 500 }
    );
  }
}

// POST /api/bgg/collection -> Import selected BGG IDs in batch
export async function POST(req: NextRequest) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  try {
    const body = await req.json();
    const items: Array<{ bggId: number; userRating?: number | null }> =
      Array.isArray(body?.items) ? body.items : [];

    const toImport = items.filter(
      (it) => it.bggId && !getGameByBggId(Number(it.bggId))
    );

    if (toImport.length === 0) {
      return NextResponse.json({ imported: 0, skipped: items.length });
    }

    const ratingsByBggId = new Map<number, number>();
    for (const it of toImport) {
      if (it.userRating && it.userRating > 0) {
        // Convert BGG 1-10 rating to 0.5-5.0 stars
        const stars = Math.max(
          0.5,
          Math.min(5, Math.round((it.userRating / 2) * 2) / 2)
        );
        ratingsByBggId.set(Number(it.bggId), stars);
      }
    }

    const detailsList = await getBggMultipleThings(
      toImport.map((i) => Number(i.bggId))
    );

    let importedCount = 0;
    for (const detail of detailsList) {
      if (getGameByBggId(detail.bggId)) continue;

      let coverLocalPath: string | null = null;
      if (detail.imageUrl) {
        coverLocalPath = await downloadAndCacheCover(
          detail.imageUrl,
          `bgg-${detail.bggId}`
        );
      }

      createGame({
        bggId: detail.bggId,
        title: detail.title,
        yearPublished: detail.yearPublished,
        description: detail.description,
        coverLocalPath,
        coverBggUrl: detail.imageUrl || detail.thumbnailUrl,
        bggRating: detail.bggRating,
        bggBayesRating: detail.bggBayesRating,
        bggRank: detail.bggRank,
        personalRating: ratingsByBggId.get(detail.bggId) ?? 0,
        minPlayers: detail.minPlayers,
        maxPlayers: detail.maxPlayers,
        bestPlayers: detail.bestPlayers,
        weightDifficulty: detail.weightDifficulty,
        minPlaytime: detail.minPlaytime,
        maxPlaytime: detail.maxPlaytime,
        categories: detail.categories,
        mechanics: detail.mechanics,
        bggSyncedAt: new Date().toISOString(),
      });
      importedCount++;
    }

    return NextResponse.json({
      imported: importedCount,
      skipped: items.length - importedCount,
    });
  } catch (err) {
    if (err instanceof BggApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Error importando la colección desde BGG." },
      { status: 500 }
    );
  }
}
