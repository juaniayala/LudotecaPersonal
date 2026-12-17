import fs from "node:fs";
import path from "node:path";

export const COVERS_DIR = path.join(process.cwd(), "storage", "covers");
export const MANUALS_DIR = path.join(process.cwd(), "storage", "manuals");

function ensureDirs() {
  if (!fs.existsSync(COVERS_DIR)) {
    fs.mkdirSync(COVERS_DIR, { recursive: true });
  }
  if (!fs.existsSync(MANUALS_DIR)) {
    fs.mkdirSync(MANUALS_DIR, { recursive: true });
  }
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function guessImageExt(urlOrName: string, contentType?: string | null): string {
  if (contentType) {
    if (contentType.includes("png")) return ".png";
    if (contentType.includes("webp")) return ".webp";
    if (contentType.includes("svg")) return ".svg";
    if (contentType.includes("gif")) return ".gif";
    if (contentType.includes("jpeg") || contentType.includes("jpg")) return ".jpg";
  }
  const cleanUrl = urlOrName.split("?")[0].toLowerCase();
  if (cleanUrl.endsWith(".png")) return ".png";
  if (cleanUrl.endsWith(".webp")) return ".webp";
  if (cleanUrl.endsWith(".svg")) return ".svg";
  if (cleanUrl.endsWith(".gif")) return ".gif";
  return ".jpg";
}

export async function downloadAndCacheCover(
  imageUrl: string,
  prefix: string
): Promise<string | null> {
  ensureDirs();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(imageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "LudotecaDigital/1.0",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;

    const contentType = res.headers.get("content-type");
    const ext = guessImageExt(imageUrl, contentType);
    const filename = sanitizeFilename(`${prefix}-${Date.now()}${ext}`);
    const fullPath = path.join(COVERS_DIR, filename);

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length < 100) return null;

    fs.writeFileSync(fullPath, buffer);
    return filename;
  } catch {
    return null;
  }
}

export async function saveUploadedCover(
  file: File,
  prefix = "upload"
): Promise<string> {
  ensureDirs();
  const ext = guessImageExt(file.name, file.type);
  const filename = sanitizeFilename(`${prefix}-${Date.now()}${ext}`);
  const fullPath = path.join(COVERS_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(fullPath, buffer);
  return filename;
}

export function saveRawCoverSvg(svgContent: string, filenameBase: string): string {
  ensureDirs();
  const filename = sanitizeFilename(`${filenameBase}.svg`);
  const fullPath = path.join(COVERS_DIR, filename);
  fs.writeFileSync(fullPath, svgContent, "utf-8");
  return filename;
}

export function deleteCoverFile(filename: string | null | undefined) {
  if (!filename) return;
  const safe = path.basename(filename);
  const fullPath = path.join(COVERS_DIR, safe);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore
    }
  }
}

export async function saveManualPdf(
  file: File,
  gameId: number
): Promise<string> {
  ensureDirs();
  const filename = sanitizeFilename(`manual-game-${gameId}-${Date.now()}.pdf`);
  const fullPath = path.join(MANUALS_DIR, filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(fullPath, buffer);
  return filename;
}

export function deleteManualFile(filename: string | null | undefined) {
  if (!filename) return;
  const safe = path.basename(filename);
  const fullPath = path.join(MANUALS_DIR, safe);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch {
      // ignore
    }
  }
}

export function getMimeTypeForCover(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}
