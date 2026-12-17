import { NextRequest, NextResponse } from "next/server";
import { getGameById, updateGame } from "@/db";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import { deleteCoverFile, saveUploadedCover } from "@/lib/storage";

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

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Seleccioná un archivo de imagen válido." },
        { status: 400 }
      );
    }

    const savedName = await saveUploadedCover(file, `cover-${game.id}`);
    deleteCoverFile(game.coverLocalPath);

    const updated = updateGame(game.id, {
      coverLocalPath: savedName,
    });

    return NextResponse.json({ game: updated });
  } catch (err) {
    return NextResponse.json(
      { error: `No se pudo subir la portada: ${(err as Error).message}` },
      { status: 500 }
    );
  }
}
