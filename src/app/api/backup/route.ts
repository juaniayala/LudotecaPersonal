import { NextRequest, NextResponse } from "next/server";
import { createGame, getGameByBggId, listGames } from "@/db";
import type { CreateOrUpdateGameInput } from "@/db/types";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import { downloadAndCacheCover } from "@/lib/storage";

export async function GET() {
  const games = listGames();
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    totalGames: games.length,
    games,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="ludoteca-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  try {
    const body = await req.json();
    const incoming: CreateOrUpdateGameInput[] = Array.isArray(body?.games)
      ? body.games
      : Array.isArray(body)
        ? body
        : [];

    const existingTitles = new Set(
      listGames().map((g) => g.title.toLowerCase().trim())
    );

    let imported = 0;
    let skipped = 0;

    for (const item of incoming) {
      if (!item.title) {
        skipped++;
        continue;
      }
      if (item.bggId && getGameByBggId(Number(item.bggId))) {
        skipped++;
        continue;
      }
      if (!item.bggId && existingTitles.has(item.title.toLowerCase().trim())) {
        skipped++;
        continue;
      }

      let coverLocalPath: string | null = null;
      if (item.coverBggUrl && item.coverBggUrl.startsWith("http")) {
        coverLocalPath = await downloadAndCacheCover(
          item.coverBggUrl,
          item.bggId ? `bgg-${item.bggId}` : "restore"
        );
      }

      createGame({
        bggId: item.bggId ?? null,
        title: item.title,
        yearPublished: item.yearPublished ?? null,
        description: item.description ?? "",
        coverLocalPath,
        coverBggUrl: item.coverBggUrl ?? null,
        bggRating: item.bggRating ?? null,
        bggBayesRating: item.bggBayesRating ?? null,
        bggRank: item.bggRank ?? null,
        personalRating: item.personalRating ?? 0,
        minPlayers: item.minPlayers ?? 1,
        maxPlayers: item.maxPlayers ?? 4,
        bestPlayers: item.bestPlayers ?? null,
        weightDifficulty: item.weightDifficulty ?? null,
        minPlaytime: item.minPlaytime ?? null,
        maxPlaytime: item.maxPlaytime ?? null,
        availabilityStatus: item.availabilityStatus ?? "available",
        loanedTo: item.loanedTo ?? null,
        loanedAt: item.loanedAt ?? null,
        manualStatus:
          item.manualStatus === "pdf_local"
            ? item.manualExternalUrl
              ? "external_link"
              : "unavailable"
            : item.manualStatus ?? "unavailable",
        manualExternalUrl: item.manualExternalUrl ?? null,
        shelfName: item.shelfName ?? null,
        notes: item.notes ?? null,
        categories: item.categories ?? [],
        mechanics: item.mechanics ?? [],
      });
      imported++;
    }

    return NextResponse.json({ imported, skipped });
  } catch (err) {
    return NextResponse.json(
      { error: `Archivo de respaldo inválido: ${(err as Error).message}` },
      { status: 400 }
    );
  }
}
