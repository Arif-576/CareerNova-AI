/**
 * Pure production data-safety helpers shared by Supabase adapter, API routes,
 * and automated data-safety tests. Contains no secrets or runtime IO.
 */

export type StorageMode = "supabase" | "local-dev-fallback" | "unavailable";

export const DB_UNAVAILABLE_CODE = "DB_UNAVAILABLE";

export interface StorageRuntimeEnv {
  NODE_ENV?: string;
  VERCEL?: string;
  CAREERNOVA_ALLOW_LOCAL_FALLBACK?: string;
}

/**
 * In production (or any Vercel deployment), temporary local filesystem storage
 * MUST NEVER be treated as a durable database unless explicitly opted in.
 */
export function isLocalFallbackAllowed(env: StorageRuntimeEnv = process.env): boolean {
  if (env.VERCEL === "1") return false;
  if (env.CAREERNOVA_ALLOW_LOCAL_FALLBACK === "1") return true;
  if (env.NODE_ENV === "production") return false;
  return true;
}

/**
 * Tables that enforce UNIQUE constraints in Postgres (see supabase/schema.sql).
 * Used by local dev fallback to preserve duplicate-key (23505) semantics.
 */
export const TABLE_UNIQUE_CONSTRAINTS: Record<string, string[][]> = {
  profiles: [["user_id"]],
  user_preferences: [["user_id"]],
  referral_codes: [["user_id"], ["code"]],
  referrals: [["invitee_user_id"]],
  daily_missions: [["user_id", "mission_date", "mission_key"]],
  weekly_reports: [["user_id", "week_start"]],
  roadmap_task_completions: [["user_id", "task_key"]],
};

/**
 * All user-owned tables deleted during GDPR / account deletion.
 * Tables with non-`user_id` ownership columns are tracked explicitly below.
 */
export const ACCOUNT_DELETION_USER_TABLES = [
  "profiles",
  "user_preferences",
  "goals",
  "job_applications",
  "job_application_events",
  "career_memories",
  "career_contacts",
  "contact_interactions",
  "offers",
  "interview_sessions",
  "roadmaps",
  "resume_reviews",
  "career_assessments",
  "daily_missions",
  "weekly_reports",
  "roadmap_task_completions",
  "referral_codes",
  "product_events",
  "product_feedback",
] as const;

export const ACCOUNT_EXPORT_TABLES = [
  { key: "profile", table: "profiles", single: true },
  { key: "preferences", table: "user_preferences", single: true },
  { key: "goals", table: "goals", single: false },
  { key: "applications", table: "job_applications", single: false },
  { key: "applicationEvents", table: "job_application_events", single: false },
  { key: "memories", table: "career_memories", single: false },
  { key: "contacts", table: "career_contacts", single: false },
  { key: "contactInteractions", table: "contact_interactions", single: false },
  { key: "offers", table: "offers", single: false },
  { key: "interviews", table: "interview_sessions", single: false },
  { key: "roadmaps", table: "roadmaps", single: false },
  { key: "roadmapTaskCompletions", table: "roadmap_task_completions", single: false },
  { key: "resumeReviews", table: "resume_reviews", single: false },
  { key: "assessments", table: "career_assessments", single: false },
  { key: "dailyMissions", table: "daily_missions", single: false },
  { key: "weeklyReports", table: "weekly_reports", single: false },
] as const;

export function extractErrorText(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) {
    const cause = (err as Error & { cause?: unknown }).cause;
    return `${err.name} ${err.message} ${extractErrorText(cause)}`.trim();
  }
  if (typeof err === "object") {
    const obj = err as Record<string, unknown>;
    return [obj.code, obj.message, obj.details, obj.hint, obj.status, obj.statusCode]
      .filter((v) => v !== undefined && v !== null)
      .map(String)
      .join(" ");
  }
  return String(err);
}

/**
 * Classifies genuine connectivity/outage errors separately from schema or auth
 * errors so schema mismatches and bad credentials ALWAYS fail loudly.
 */
export function isNetworkOutageError(err: unknown): boolean {
  if (!err) return false;
  const obj = typeof err === "object" ? (err as Record<string, unknown>) : {};
  const code = typeof obj.code === "string" ? obj.code : "";
  if (
    [
      DB_UNAVAILABLE_CODE,
      "08000",
      "08003",
      "08006",
      "ENOTFOUND",
      "EAI_AGAIN",
      "ECONNREFUSED",
      "ECONNRESET",
      "ETIMEDOUT",
      "UND_ERR_CONNECT_TIMEOUT",
    ].includes(code)
  ) {
    return true;
  }

  // Never mask Postgres schema/constraint/auth failures as outages.
  if (/^(42|22|23|PGRST)/.test(code)) return false;

  const text = extractErrorText(err).toLowerCase();
  return (
    text.includes("enotfound") ||
    text.includes("eai_again") ||
    text.includes("econnrefused") ||
    text.includes("econnreset") ||
    text.includes("etimedout") ||
    text.includes("fetch failed") ||
    text.includes("failed to fetch") ||
    text.includes("supabase is not configured") ||
    text.includes("timeout") ||
    text.includes("aborted") ||
    text.includes("bad gateway") ||
    text.includes("service unavailable") ||
    text.includes("network")
  );
}

export function isDatabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  return code === DB_UNAVAILABLE_CODE || isNetworkOutageError(err);
}

export function createDatabaseUnavailableError(
  message = "Database is currently unavailable. Your changes were not saved — please retry.",
) {
  return {
    code: DB_UNAVAILABLE_CODE,
    message,
    details: "No durable database connection is available.",
  };
}

/**
 * Checks whether inserting `candidate` violates any unique constraint defined
 * for `table` against `existingRows`.
 */
export function findUniqueConstraintViolation(
  table: string,
  existingRows: Array<Record<string, unknown>>,
  candidate: Record<string, unknown>,
): string[] | null {
  const constraints = TABLE_UNIQUE_CONSTRAINTS[table] || [];
  for (const cols of constraints) {
    const allPresent = cols.every(
      (col) => candidate[col] !== undefined && candidate[col] !== null && candidate[col] !== "",
    );
    if (!allPresent) continue;
    const conflict = existingRows.some((row) => cols.every((col) => row[col] === candidate[col]));
    if (conflict) return cols;
  }
  return null;
}

/**
 * Returns only completion rows that do not already exist in the authoritative
 * cloud dataset so reconnection never duplicates XP or overwrites cloud state.
 */
export function computeNewCompletionsForReconnect<
  T extends { user_id: string; task_key: string; completed_at?: string },
>(localRows: T[], cloudRows: T[]): T[] {
  const existing = new Set(cloudRows.map((r) => `${r.user_id}::${r.task_key}`));
  const seen = new Set<string>();
  const toInsert: T[] = [];
  for (const row of localRows) {
    const key = `${row.user_id}::${row.task_key}`;
    if (existing.has(key) || seen.has(key)) continue;
    seen.add(key);
    toInsert.push(row);
  }
  return toInsert;
}

/**
 * Normalizes a course completion title key for duplicate-XP detection.
 */
export function normalizeCourseCompletionTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ").toLowerCase();
}
