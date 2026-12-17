import { NextRequest, NextResponse } from "next/server";
import { getSetting } from "@/db";

export function getConfiguredPin(): string {
  const envPin = (process.env.LUDOTECA_PIN || "").trim();
  if (envPin) return envPin;
  const dbPin = (getSetting("ludoteca_pin") || "").trim();
  return dbPin;
}

export function isWriteAuthorized(req: NextRequest): boolean {
  const requiredPin = getConfiguredPin();
  if (!requiredPin) return true;

  const headerPin = (req.headers.get("x-ludoteca-pin") || "").trim();
  const cookiePin = (req.cookies.get("ludoteca_pin")?.value || "").trim();

  return headerPin === requiredPin || cookiePin === requiredPin;
}

export function unauthorizedWriteResponse() {
  return NextResponse.json(
    {
      error:
        "Modo protegido activo. Ingresá el PIN de edición para modificar la ludoteca.",
      requiresPin: true,
    },
    { status: 401 }
  );
}
