import { NextRequest, NextResponse } from "next/server";
import { BggApiError, getBggThingDetails } from "@/lib/bgg-client";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const bggId = Number(id);
  if (!bggId || Number.isNaN(bggId)) {
    return NextResponse.json({ error: "ID de BGG inválido." }, { status: 400 });
  }

  const refresh = req.nextUrl.searchParams.get("refresh") === "1";

  try {
    const details = await getBggThingDetails(bggId, refresh);
    return NextResponse.json({ game: details });
  } catch (err) {
    if (err instanceof BggApiError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: "Error obteniendo detalles del juego desde BGG." },
      { status: 500 }
    );
  }
}
