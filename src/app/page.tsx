import { cookies } from "next/headers";
import { getSetting, listGames } from "@/db";
import { getConfiguredPin } from "@/lib/auth";
import { getBggToken } from "@/lib/bgg-client";
import { LudotecaClient } from "@/components/LudotecaClient";
import type { PublicSettings } from "@/components/game/SettingsAndStatsModal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const games = listGames();
  const cookieStore = await cookies();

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

  const requiredPin = getConfiguredPin();
  const cookiePin = (cookieStore.get("ludoteca_pin")?.value || "").trim();
  const canEdit = !requiredPin || cookiePin === requiredPin;

  const initialSettings: PublicSettings = {
    ludotecaName: name,
    ludotecaSubtitle: subtitle,
    hasBggToken: Boolean(token),
    maskedBggToken: maskedToken,
    pinRequired: Boolean(requiredPin),
    canEdit,
    pinFromEnv: Boolean((process.env.LUDOTECA_PIN || "").trim()),
    tokenFromEnv: Boolean((process.env.BGG_API_TOKEN || "").trim()),
  };

  return (
    <LudotecaClient
      initialGames={games}
      initialSettings={initialSettings}
    />
  );
}
