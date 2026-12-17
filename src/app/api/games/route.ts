import { NextRequest, NextResponse } from "next/server";
import { createGame, getGameByBggId, listGames } from "@/db";
import type { CreateOrUpdateGameInput } from "@/db/types";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import { downloadAndCacheCover } from "@/lib/storage";

export async function GET() {
  const games = listGames();
  return NextResponse.json({ games });
}

export async function POST(req: NextRequest) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  try {
    const body = (await req.json()) as CreateOrUpdateGameInput;
    if (!body.title || !body.title.trim()) {
      return NextResponse.json(
        { error: "El título del juego es obligatorio." },
        { status: 400 }
      );
    }

    if (body.bggId) {
      const existing = getGameByBggId(Number(body.bggId));
      if (existing) {
        return NextResponse.json(
          {
            error: `"${existing.title}" ya está en tu ludoteca.`,
            game: existing,
          },
          { status: 409 }
        );
      }
    }

    let coverLocalPath = body.coverLocalPath ?? null;
    if (!coverLocalPath && body.coverBggUrl) {
      coverLocalPath = await downloadAndCacheCover(
        body.coverBggUrl,
        body.bggId ? `bgg-${body.bggId}` : "custom"
      );
    }

    const created = createGame({
      ...body,
      coverLocalPath,
      bggSyncedAt: body.bggId ? new Date().toISOString() : null,
    });

    return NextResponse.json({ game: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: `No se pudo guardar el juego: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}
