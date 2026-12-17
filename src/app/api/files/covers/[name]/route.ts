import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { COVERS_DIR, getMimeTypeForCover } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const safeName = path.basename(decodeURIComponent(name));
  const fullPath = path.join(COVERS_DIR, safeName);

  if (!fs.existsSync(fullPath)) {
    return new NextResponse("Portada no encontrada", { status: 404 });
  }

  const buffer = fs.readFileSync(fullPath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": getMimeTypeForCover(safeName),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
