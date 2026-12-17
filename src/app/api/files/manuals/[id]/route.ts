import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getGameById, updateGame } from "@/db";
import { isWriteAuthorized, unauthorizedWriteResponse } from "@/lib/auth";
import {
  deleteManualFile,
  MANUALS_DIR,
  sanitizeFilename,
  saveManualPdf,
} from "@/lib/storage";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const game = getGameById(Number(id));
  if (!game || !game.manualPdfPath) {
    return new NextResponse("Manual PDF no disponible", { status: 404 });
  }

  const safeName = path.basename(game.manualPdfPath);
  const fullPath = path.join(MANUALS_DIR, safeName);
  if (!fs.existsSync(fullPath)) {
    return new NextResponse("Archivo PDF no encontrado", { status: 404 });
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  const niceName = sanitizeFilename(`Manual-${game.title}.pdf`);
  const buffer = fs.readFileSync(fullPath);

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${
        download ? "attachment" : "inline"
      }; filename="${niceName}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}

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
        { error: "Adjuntá un archivo PDF válido." },
        { status: 400 }
      );
    }

    if (
      !file.name.toLowerCase().endsWith(".pdf") &&
      file.type !== "application/pdf"
    ) {
      return NextResponse.json(
        { error: "El manual debe estar en formato PDF (.pdf)." },
        { status: 400 }
      );
    }

    const savedPdf = await saveManualPdf(file, game.id);
    deleteManualFile(game.manualPdfPath);

    const updated = updateGame(game.id, {
      manualPdfPath: savedPdf,
      manualStatus: "pdf_local",
    });

    return NextResponse.json({ game: updated });
  } catch (err) {
    return NextResponse.json(
      { error: `No se pudo guardar el manual: ${(err as Error).message}` },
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
  const game = getGameById(Number(id));
  if (!game) {
    return NextResponse.json({ error: "Juego no encontrado." }, { status: 404 });
  }

  deleteManualFile(game.manualPdfPath);
  const updated = updateGame(game.id, {
    manualPdfPath: null,
    manualStatus: game.manualExternalUrl ? "external_link" : "unavailable",
  });

  return NextResponse.json({ game: updated });
}
