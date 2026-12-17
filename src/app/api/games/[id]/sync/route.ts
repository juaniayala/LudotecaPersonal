import { NextRequest, NextResponse } from "next/server";
import { getGameById, updateGame } from "@/db";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import { BggApiError, getBggThingDetails } from "@/lib/bgg-client";
import { deleteCoverFile, downloadAndCacheCover } from "@/lib/storage";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  const { id } = await context.params;
  const game = getGameById(Number(id));
  if (!game) {
    return NextResponse.json({ error: "Juego no encontrado." }, { status: 404 });
  }
  if (!game.bggId) {
    return NextResponse.json(
      { error: "Este juego no tiene un ID de BoardGameGeek asociado." },
      { status: 400 }
    );
  }

  try {
    const details = await getBggThingDetails(game.bggId, true);

    let coverLocalPath = game.coverLocalPath;
    if (
      details.imageUrl &&
      (!coverLocalPath || coverLocalPath.startsWith("demo-"))
    ) {
      const freshCover = await downloadAndCacheCover(
        details.imageUrl,
        `bgg-${game.bggId}`
      );
      if (freshCover) {
        deleteCoverFile(game.coverLocalPath);
        coverLocalPath = freshCover;
      }
    }

    const updated = updateGame(game.id, {
      yearPublished: details.yearPublished ?? game.yearPublished,
      description: details.description || game.description,
      coverLocalPath,
      coverBggUrl: details.imageUrl || game.coverBggUrl,
      bggRating: details.bggRating,
      bggBayesRating: details.bggBayesRating,
      bggRank: details.bggRank,
      minPlayers: details.minPlayers,
      maxPlayers: details.maxPlayers,
      bestPlayers: details.bestPlayers,
      weightDifficulty: details.weightDifficulty,
      minPlaytime: details.minPlaytime,
      maxPlaytime: details.maxPlaytime,
      categories:
        details.categories.length > 0 ? details.categories : game.categories,
      mechanics:
        details.mechanics.length > 0 ? details.mechanics : game.mechanics,
      bggSyncedAt: new Date().toISOString(),
    });

    return NextResponse.json({ game: updated });
  } catch (err) {
    if (err instanceof BggApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "No se pudo sincronizar con BoardGameGeek." },
      { status: 500 }
    );
  }
}
