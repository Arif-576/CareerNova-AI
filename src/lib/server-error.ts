import { NextResponse } from "next/server";
import { isDatabaseUnavailableError } from "./data-safety";

export function logApiFailure(scope: string, error: unknown) {
  const requestId = crypto.randomUUID();
  const candidate = error && typeof error === "object" ? (error as { name?: unknown; code?: unknown }) : {};
  const code = typeof candidate.code === "string" ? candidate.code.slice(0, 40) : undefined;
  console.error(
    JSON.stringify({
      level: "error",
      scope,
      requestId,
      errorName: typeof candidate.name === "string" ? candidate.name : "UnknownError",
      code,
    }),
  );
  return requestId;
}

export function apiDatabaseErrorResponse(scope: string, error: unknown, fallbackMessage: string) {
  const requestId = logApiFailure(scope, error);
  if (isDatabaseUnavailableError(error)) {
    return NextResponse.json(
      {
        error: "Unable to save right now. Database is unavailable — please retry.",
        code: "DB_UNAVAILABLE",
        durable: false,
        requestId,
      },
      { status: 503 },
    );
  }
  return NextResponse.json({ error: fallbackMessage, requestId }, { status: 500 });
}
