import { NextRequest, NextResponse } from "next/server";
import { BggApiError, getBggToken, searchBggGames } from "@/lib/bgg-client";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q") || "";
  if (query.trim().length < 2) {
    return NextResponse.json({ results: [], hasToken: Boolean(getBggToken()) });
  }

  try {
    const results = await searchBggGames(query);
    return NextResponse.json({
      results,
      hasToken: Boolean(getBggToken()),
    });
  } catch (err) {
    if (err instanceof BggApiError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          hasToken: Boolean(getBggToken()),
        },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Error inesperado consultando BoardGameGeek." },
      { status: 500 }
    );
  }
}
