import { NextRequest, NextResponse } from "next/server";
import { getSetting, setSetting } from "@/db";
import {
  getConfiguredPin,
  isWriteAuthorized,
  unauthorizedWriteResponse,
} from "@/lib/auth";
import { getBggToken } from "@/lib/bgg-client";

export async function GET(req: NextRequest) {
  const name =
    getSetting("ludoteca_name") ||
    process.env.NEXT_PUBLIC_LUDOTECA_NAME ||
    "Mi Ludoteca";
  const subtitle =
    getSetting("ludoteca_subtitle") ||
    "Estantería personal de juegos de mesa";

  const token = getBggToken();
  const maskedToken = token
    ? `${token.slice(0, 4)}••••••••${token.slice(-4)}`
    : null;

  const pinRequired = Boolean(getConfiguredPin());
  const canEdit = isWriteAuthorized(req);

  return NextResponse.json({
    ludotecaName: name,
    ludotecaSubtitle: subtitle,
    hasBggToken: Boolean(token),
    maskedBggToken: maskedToken,
    pinRequired,
    canEdit,
    pinFromEnv: Boolean((process.env.LUDOTECA_PIN || "").trim()),
    tokenFromEnv: Boolean((process.env.BGG_API_TOKEN || "").trim()),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Action 1: Unlock with PIN
  if (body.action === "unlock") {
    const requiredPin = getConfiguredPin();
    const candidate = String(body.pin || "").trim();
    if (requiredPin && candidate !== requiredPin) {
      return NextResponse.json(
        { error: "PIN incorrecto." },
        { status: 401 }
      );
    }
    const res = NextResponse.json({ ok: true, canEdit: true });
    if (requiredPin) {
      res.cookies.set("ludoteca_pin", candidate, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  }

  if (body.action === "lock") {
    const res = NextResponse.json({
      ok: true,
      canEdit: !getConfiguredPin(),
    });
    res.cookies.delete("ludoteca_pin");
    return res;
  }

  // Updating settings requires write authorization
  if (!isWriteAuthorized(req)) {
    return unauthorizedWriteResponse();
  }

  if (typeof body.ludotecaName === "string" && body.ludotecaName.trim()) {
    setSetting("ludoteca_name", body.ludotecaName.trim());
  }
  if (typeof body.ludotecaSubtitle === "string") {
    setSetting("ludoteca_subtitle", body.ludotecaSubtitle.trim());
  }
  if (typeof body.bggApiToken === "string") {
    setSetting("bgg_api_token", body.bggApiToken.trim());
  }
  if (
    typeof body.newPin === "string" &&
    !(process.env.LUDOTECA_PIN || "").trim()
  ) {
    setSetting("ludoteca_pin", body.newPin.trim());
  }

  const updatedPin = getConfiguredPin();
  const res = NextResponse.json({
    ok: true,
    hasBggToken: Boolean(getBggToken()),
    pinRequired: Boolean(updatedPin),
  });

  if (updatedPin && typeof body.newPin === "string" && body.newPin.trim()) {
    res.cookies.set("ludoteca_pin", body.newPin.trim(), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return res;
}
