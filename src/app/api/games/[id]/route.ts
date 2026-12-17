import { NextRequest, NextResponse } from "next/server";
import { deleteGame, getGameById, updateGame } from "@/db";
import type { CreateOrUpdateGameInput } from "@/db/types";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import {
  deleteCoverFile,
  deleteManualFile,
  downloadAndCacheCover,
} from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const game = getGameById(Number(id));
  if (!game) {
    return NextResponse.json({ error: "Juego no encontrado." }, { status: 404 });
  }
  return NextResponse.json({ game });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  const { id } = await context.params;
  const gameId = Number(id);
  const existing = getGameById(gameId);
  if (!existing) {
    return NextResponse.json({ error: "Juego no encontrado." }, { status: 404 });
  }

  try {
    const patch = (await req.json()) as Partial<CreateOrUpdateGameInput>;

    // If user updated external cover URL and cleared local cover, cache it
    if (
      patch.coverBggUrl &&
      patch.coverBggUrl !== existing.coverBggUrl &&
      !patch.coverLocalPath
    ) {
      const downloaded = await downloadAndCacheCover(
        patch.coverBggUrl,
        existing.bggId ? `bgg-${existing.bggId}` : `game-${gameId}`
      );
      if (downloaded) {
        deleteCoverFile(existing.coverLocalPath);
        patch.coverLocalPath = downloaded;
      }
    }

    const updated = updateGame(gameId, patch);
    return NextResponse.json({ game: updated });
  } catch (err) {
    return NextResponse.json(
      { error: `Error actualizando el juego: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  const { id } = await context.params;
  const removed = deleteGame(Number(id));
  if (!removed) {
    return NextResponse.json({ error: "Juego no encontrado." }, { status: 404 });
  }

  deleteCoverFile(removed.coverLocalPath);
  deleteManualFile(removed.manualPdfPath);

  return NextResponse.json({ ok: true });
}
