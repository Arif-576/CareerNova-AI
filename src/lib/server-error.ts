export function logApiFailure(scope: string, error: unknown) {
  const requestId = crypto.randomUUID();
  const candidate = error && typeof error === "object" ? error as { name?: unknown; code?: unknown } : {};
  const code = typeof candidate.code === "string" ? candidate.code.slice(0, 40) : undefined;
  console.error(JSON.stringify({ level: "error", scope, requestId, errorName: typeof candidate.name === "string" ? candidate.name : "UnknownError", code }));
  return requestId;
}
