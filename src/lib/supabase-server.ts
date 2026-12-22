import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import dns from "node:dns/promises";
import fs from "node:fs";
import path from "node:path";
import {
  createDatabaseUnavailableError,
  findUniqueConstraintViolation,
  isLocalFallbackAllowed,
  isNetworkOutageError,
  type StorageMode,
} from "./data-safety";

type Row = Record<string, unknown>;

type FilterSpec =
  | { type: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "is" | "ilike"; col: string; val: unknown }
  | { type: "in"; col: string; vals: unknown[] }
  | { type: "not"; col: string; op: string; val: unknown };

type OrderSpec = { col: string; ascending: boolean; nullsFirst?: boolean };

type QueryResult<T = unknown> = {
  data: T;
  error: { message: string; code?: string; details?: string; hint?: string } | null;
  count?: number | null;
};

const STORE_PATH = path.join("/tmp", "careernova-local-db.json");
const FALLBACK_COOLDOWN_MS = 30_000;

interface GlobalStoreState {
  tables: Record<string, Row[]>;
  loaded: boolean;
  fallbackUntil: number;
  lastCheckedUrl: string;
  dnsOk: boolean | null;
  dnsCheckedAt: number;
  warnedOnce: boolean;
  lastMode: StorageMode;
  lastOutageReason: string | null;
}

const globalRef = globalThis as typeof globalThis & {
  __careernovaSupabaseFallback?: GlobalStoreState;
};

function getState(): GlobalStoreState {
  if (!globalRef.__careernovaSupabaseFallback) {
    globalRef.__careernovaSupabaseFallback = {
      tables: {},
      loaded: false,
      fallbackUntil: 0,
      lastCheckedUrl: "",
      dnsOk: null,
      dnsCheckedAt: 0,
      warnedOnce: false,
      lastMode: "supabase",
      lastOutageReason: null,
    };
  }
  const state = globalRef.__careernovaSupabaseFallback;
  if (isLocalFallbackAllowed() && !state.loaded) {
    state.loaded = true;
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, "utf8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          state.tables = parsed as Record<string, Row[]>;
        }
      }
    } catch {
      // Ignore unreadable cache file in local dev fallback.
    }
  }
  return state;
}

function persistTables(tables: Record<string, Row[]>) {
  if (!isLocalFallbackAllowed()) return;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(tables), "utf8");
  } catch {
    // Ephemeral / read-only filesystem fallback in local dev only.
  }
}

function clone<T>(value: T): T {
  if (value === null || value === undefined) return value;
  return JSON.parse(JSON.stringify(value)) as T;
}

function getSupabaseConfig(): { url: string; key: string } | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const rawKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!rawUrl || !rawKey) return null;
  if (/your[_-]|example\.supabase\.co|placeholder/i.test(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return { url: rawUrl.replace(/\/+$/, ""), key: rawKey };
  } catch {
    return null;
  }
}

function applyDefaults(table: string, row: Row): Row {
  const now = new Date().toISOString();
  const base: Row = { ...row };
  if (table !== "profiles" && table !== "referral_codes" && table !== "user_preferences" && !base.id) {
    base.id = crypto.randomUUID();
  }
  if (!base.created_at) base.created_at = now;

  if (table === "profiles") {
    return {
      age: null,
      country: "",
      education: "",
      current_role: "",
      experience: "",
      dream_career: "",
      skills: [],
      interests: [],
      weekly_hours: 5,
      avatar_url: "",
      updated_at: now,
      ...base,
    };
  }
  if (table === "goals") {
    return {
      category: "Other",
      description: "",
      target_date: null,
      progress: 0,
      updated_at: now,
      ...base,
    };
  }
  if (table === "job_applications") {
    return {
      job_url: "",
      location: "",
      status: "researching",
      job_description: "",
      notes: "",
      next_action: "",
      follow_up_date: null,
      fit_report: null,
      copilot_drafts: null,
      applied_at: null,
      updated_at: now,
      ...base,
    };
  }
  if (table === "daily_missions") {
    return {
      application_id: null,
      action_href: "/applications",
      estimated_minutes: 10,
      status: "pending",
      completed_at: null,
      ...base,
    };
  }
  if (table === "career_memories") {
    return {
      evidence: "",
      source: "user",
      tags: [],
      pinned: false,
      updated_at: now,
      ...base,
    };
  }
  if (table === "career_contacts") {
    return {
      company: "",
      role_title: "",
      email: "",
      linkedin_url: "",
      relationship: "Other",
      referral_status: "none",
      notes: "",
      next_follow_up: null,
      last_contacted_at: null,
      updated_at: now,
      ...base,
    };
  }
  if (table === "offers") {
    return {
      application_id: null,
      status: "considering",
      base_salary: null,
      bonus: null,
      currency: "USD",
      equity: "",
      location: "",
      deadline: null,
      decision_date: null,
      notes: "",
      updated_at: now,
      ...base,
    };
  }
  if (table === "interview_sessions") {
    return {
      role: "",
      application_id: null,
      interview_stage: "practice",
      outcome: "unreported",
      outcome_notes: "",
      feedback_used: false,
      ...base,
    };
  }
  if (table === "product_events") {
    return { route: "", feature: "", step: null, ...base };
  }
  if (table === "product_feedback") {
    return { message: "", route: "", ...base };
  }
  if (table === "referrals") {
    return { status: "joined", ...base };
  }
  if (table === "weekly_reports" || table === "roadmaps") {
    return { updated_at: now, ...base };
  }
  if (table === "roadmap_task_completions") {
    return { xp_awarded: 0, completed_at: now, ...base };
  }
  return base;
}

function parseInList(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    const trimmed = val.trim();
    const inner = trimmed.startsWith("(") && trimmed.endsWith(")")
      ? trimmed.slice(1, -1)
      : trimmed;
    return inner
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  return [];
}

function matchesFilters(row: Row, filters: FilterSpec[]): boolean {
  for (const f of filters) {
    const cell = row[f.col];
    if (f.type === "eq") {
      if (cell !== f.val) return false;
    } else if (f.type === "neq") {
      if (cell === f.val) return false;
    } else if (f.type === "gt") {
      if (cell === null || cell === undefined || String(cell) <= String(f.val)) return false;
    } else if (f.type === "gte") {
      if (cell === null || cell === undefined || String(cell) < String(f.val)) return false;
    } else if (f.type === "lt") {
      if (cell === null || cell === undefined || String(cell) >= String(f.val)) return false;
    } else if (f.type === "lte") {
      if (cell === null || cell === undefined || String(cell) > String(f.val)) return false;
    } else if (f.type === "is") {
      if ((cell ?? null) !== (f.val ?? null)) return false;
    } else if (f.type === "ilike") {
      const pattern = String(f.val ?? "").replace(/^%+|%+$/g, "").toLowerCase();
      if (!String(cell ?? "").toLowerCase().includes(pattern)) return false;
    } else if (f.type === "in") {
      if (!f.vals.map(String).includes(String(cell ?? ""))) return false;
    } else if (f.type === "not" && f.op === "in") {
      const excluded = parseInList(f.val);
      if (excluded.includes(String(cell ?? ""))) return false;
    }
  }
  return true;
}

function sortRows(rows: Row[], orders: OrderSpec[]): Row[] {
  if (!orders.length) return rows;
  return [...rows].sort((a, b) => {
    for (const order of orders) {
      const av = a[order.col];
      const bv = b[order.col];
      const aNull = av === null || av === undefined;
      const bNull = bv === null || bv === undefined;
      if (aNull && bNull) continue;
      if (aNull) return order.nullsFirst ? -1 : 1;
      if (bNull) return order.nullsFirst ? 1 : -1;
      let cmp = 0;
      if (typeof av === "number" && typeof bv === "number") {
        cmp = av - bv;
      } else {
        cmp = String(av).localeCompare(String(bv));
      }
      if (cmp !== 0) return order.ascending ? cmp : -cmp;
    }
    return 0;
  });
}

function projectRow(row: Row, columns?: string): Row {
  if (!columns || columns.trim() === "*") return clone(row);
  const cols = columns
    .split(",")
    .map((c) => c.trim())
    .filter(Boolean);
  if (!cols.length || cols.includes("*")) return clone(row);
  const projected: Row = {};
  for (const col of cols) {
    if (col in row) projected[col] = clone(row[col]);
  }
  return projected;
}

interface QueryDescriptor {
  table: string;
  op: "select" | "insert" | "upsert" | "update" | "delete";
  payload?: unknown;
  upsertOptions?: { onConflict?: string; ignoreDuplicates?: boolean };
  returning: boolean;
  selectColumns?: string;
  selectOptions?: { count?: "exact" | "planned" | "estimated"; head?: boolean };
  filters: FilterSpec[];
  orders: OrderSpec[];
  limitCount: number | null;
  terminator: "list" | "single" | "maybeSingle";
  calls: Array<{ method: string; args: unknown[] }>;
}

function executeLocalQuery(q: QueryDescriptor): QueryResult {
  const state = getState();
  state.lastMode = "local-dev-fallback";
  if (!state.tables[q.table]) state.tables[q.table] = [];
  const rows = state.tables[q.table];

  if (q.op === "select") {
    const filtered = sortRows(
      rows.filter((r) => matchesFilters(r, q.filters)),
      q.orders,
    );
    const totalCount = filtered.length;
    const limited = q.limitCount !== null ? filtered.slice(0, q.limitCount) : filtered;
    const countVal = q.selectOptions?.count === "exact" ? totalCount : undefined;

    if (q.terminator === "single") {
      if (!limited.length) {
        return {
          data: null,
          error: { code: "PGRST116", message: "The result contains 0 rows" },
          ...(countVal !== undefined ? { count: countVal } : {}),
        };
      }
      return {
        data: projectRow(limited[0], q.selectColumns),
        error: null,
        ...(countVal !== undefined ? { count: countVal } : {}),
      };
    }

    if (q.terminator === "maybeSingle") {
      return {
        data: limited[0] ? projectRow(limited[0], q.selectColumns) : null,
        error: null,
        ...(countVal !== undefined ? { count: countVal } : {}),
      };
    }

    if (q.selectOptions?.head) {
      return {
        data: null,
        error: null,
        ...(countVal !== undefined ? { count: countVal } : {}),
      };
    }

    return {
      data: limited.map((r) => projectRow(r, q.selectColumns)),
      error: null,
      ...(countVal !== undefined ? { count: countVal } : {}),
    };
  }

  if (q.op === "insert") {
    const input = Array.isArray(q.payload) ? q.payload : [q.payload];
    const staged: Row[] = [];
    for (const rawItem of input) {
      const candidate = applyDefaults(q.table, clone(rawItem as Row));
      const violation = findUniqueConstraintViolation(q.table, [...rows, ...staged], candidate);
      if (violation) {
        return {
          data: null,
          error: {
            code: "23505",
            message: `duplicate key value violates unique constraint on (${violation.join(", ")})`,
          },
        };
      }
      staged.push(candidate);
    }
    rows.push(...staged);
    persistTables(state.tables);
    return formatMutationResult(staged, q);
  }

  if (q.op === "upsert") {
    const input = Array.isArray(q.payload) ? q.payload : [q.payload];
    const conflictCols = (
      q.upsertOptions?.onConflict ||
      (q.table === "profiles" || q.table === "referral_codes" || q.table === "user_preferences"
        ? "user_id"
        : "id")
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const affected: Row[] = [];
    for (const rawItem of input) {
      const item = clone(rawItem as Row);
      const idx = rows.findIndex((existing) =>
        conflictCols.every((col) => existing[col] !== undefined && existing[col] === item[col]),
      );
      if (idx >= 0) {
        if (q.upsertOptions?.ignoreDuplicates) {
          affected.push(rows[idx]);
        } else {
          const merged: Row = {
            ...rows[idx],
            ...item,
            created_at: rows[idx].created_at,
          };
          if (rows[idx].id !== undefined && merged.id === undefined) merged.id = rows[idx].id;
          rows[idx] = merged;
          affected.push(merged);
        }
      } else {
        const created = applyDefaults(q.table, item);
        const otherViolation = findUniqueConstraintViolation(q.table, rows, created);
        if (otherViolation) {
          if (q.upsertOptions?.ignoreDuplicates) continue;
          return {
            data: null,
            error: {
              code: "23505",
              message: `duplicate key value violates unique constraint on (${otherViolation.join(", ")})`,
            },
          };
        }
        rows.push(created);
        affected.push(created);
      }
    }
    persistTables(state.tables);
    return formatMutationResult(affected, q);
  }

  if (q.op === "update") {
    const patch = clone((q.payload || {}) as Row);
    const updated: Row[] = [];
    for (let i = 0; i < rows.length; i++) {
      if (matchesFilters(rows[i], q.filters)) {
        rows[i] = { ...rows[i], ...patch };
        updated.push(rows[i]);
      }
    }
    persistTables(state.tables);
    return formatMutationResult(updated, q);
  }

  // delete
  const removed: Row[] = [];
  const kept: Row[] = [];
  for (const row of rows) {
    if (matchesFilters(row, q.filters)) removed.push(row);
    else kept.push(row);
  }
  state.tables[q.table] = kept;
  persistTables(state.tables);
  return formatMutationResult(removed, q);
}

function formatMutationResult(rows: Row[], q: QueryDescriptor): QueryResult {
  if (!q.returning) return { data: null, error: null };
  if (q.terminator === "single") {
    if (!rows.length) {
      return { data: null, error: { code: "PGRST116", message: "The result contains 0 rows" } };
    }
    return { data: projectRow(rows[0], q.selectColumns), error: null };
  }
  if (q.terminator === "maybeSingle") {
    return { data: rows[0] ? projectRow(rows[0], q.selectColumns) : null, error: null };
  }
  return { data: rows.map((r) => projectRow(r, q.selectColumns)), error: null };
}

let pendingDnsCheck: Promise<boolean> | null = null;

async function checkSupabaseReachable(state: GlobalStoreState): Promise<boolean> {
  const cfg = getSupabaseConfig();
  if (!cfg) return false;

  const now = Date.now();
  if (state.lastCheckedUrl !== cfg.url) {
    state.lastCheckedUrl = cfg.url;
    state.dnsOk = null;
    state.dnsCheckedAt = 0;
    state.fallbackUntil = 0;
    state.warnedOnce = false;
    state.lastOutageReason = null;
  }

  if (state.dnsOk !== null && now - state.dnsCheckedAt < FALLBACK_COOLDOWN_MS) {
    return state.dnsOk;
  }

  if (pendingDnsCheck) return pendingDnsCheck;

  state.dnsCheckedAt = now;
  pendingDnsCheck = (async () => {
    try {
      const { hostname } = new URL(cfg.url);
      await dns.lookup(hostname);
      state.dnsOk = true;
      state.fallbackUntil = 0;
      state.lastOutageReason = null;
      if (state.warnedOnce) {
        state.warnedOnce = false;
        console.info("[careernova] Supabase DNS reachable again; using authoritative Supabase database.");
      }
      return true;
    } catch {
      state.dnsOk = false;
      recordOutage(state, "Supabase hostname could not be resolved");
      return false;
    } finally {
      pendingDnsCheck = null;
    }
  })();

  return pendingDnsCheck;
}

function recordOutage(state: GlobalStoreState, reason: string) {
  state.fallbackUntil = Date.now() + FALLBACK_COOLDOWN_MS;
  state.dnsOk = false;
  state.lastOutageReason = reason;
  const fallbackAllowed = isLocalFallbackAllowed();
  state.lastMode = fallbackAllowed ? "local-dev-fallback" : "unavailable";
  if (!state.warnedOnce) {
    state.warnedOnce = true;
    if (fallbackAllowed) {
      console.info(`[careernova] ${reason}; using NON-DURABLE local dev fallback store.`);
    } else {
      console.error(`[careernova] ${reason}; production database unavailable — refusing temporary local storage.`);
    }
  }
}

function handleUnavailable(state: GlobalStoreState, reason: string, q: QueryDescriptor): QueryResult {
  recordOutage(state, reason);
  if (isLocalFallbackAllowed()) {
    return executeLocalQuery(q);
  }
  return {
    data: null,
    error: createDatabaseUnavailableError(),
  };
}

async function runQuery(
  realClient: SupabaseClient | null,
  q: QueryDescriptor,
): Promise<QueryResult> {
  const state = getState();
  const fallbackAllowed = isLocalFallbackAllowed();

  if (!realClient) {
    return handleUnavailable(state, "Supabase is not configured", q);
  }

  // If the configured URL changed since last outage, clear cooldown immediately.
  const cfg = getSupabaseConfig();
  if (cfg && state.lastCheckedUrl !== cfg.url) {
    state.lastCheckedUrl = cfg.url;
    state.dnsOk = null;
    state.dnsCheckedAt = 0;
    state.fallbackUntil = 0;
    state.warnedOnce = false;
  }

  if (Date.now() < state.fallbackUntil) {
    if (fallbackAllowed) return executeLocalQuery(q);
    state.lastMode = "unavailable";
    return { data: null, error: createDatabaseUnavailableError() };
  }

  const reachable = await checkSupabaseReachable(state);
  if (!reachable) {
    if (fallbackAllowed) return executeLocalQuery(q);
    state.lastMode = "unavailable";
    return { data: null, error: createDatabaseUnavailableError() };
  }

  try {
    let builder: unknown = realClient.from(q.table);
    for (const call of q.calls) {
      const fn = (builder as Record<string, (...args: unknown[]) => unknown>)[call.method];
      builder = fn.apply(builder, call.args);
    }
    const result = (await (builder as PromiseLike<QueryResult>)) as QueryResult;

    if (result?.error && isNetworkOutageError(result.error)) {
      return handleUnavailable(state, "Supabase connection error", q);
    }

    // Authoritative Supabase responded (either success or real DB/schema/constraint error).
    state.lastMode = "supabase";
    state.lastOutageReason = null;
    return result;
  } catch (err) {
    if (isNetworkOutageError(err)) {
      return handleUnavailable(state, "Supabase request failed", q);
    }
    throw err;
  }
}

class ResilientQueryBuilder implements PromiseLike<QueryResult> {
  private q: QueryDescriptor;
  private realClient: SupabaseClient | null;

  constructor(realClient: SupabaseClient | null, table: string) {
    this.realClient = realClient;
    this.q = {
      table,
      op: "select",
      returning: false,
      filters: [],
      orders: [],
      limitCount: null,
      terminator: "list",
      calls: [],
    };
  }

  select(columns?: string, options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }) {
    this.q.calls.push({
      method: "select",
      args: options !== undefined ? [columns ?? "*", options] : columns !== undefined ? [columns] : [],
    });
    this.q.selectColumns = columns;
    this.q.selectOptions = options;
    if (this.q.calls.length === 1) {
      this.q.op = "select";
    } else {
      this.q.returning = true;
    }
    return this;
  }

  insert(values: unknown) {
    this.q.op = "insert";
    this.q.payload = values;
    this.q.calls.push({ method: "insert", args: [values] });
    return this;
  }

  upsert(values: unknown, options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.q.op = "upsert";
    this.q.payload = values;
    this.q.upsertOptions = options;
    this.q.calls.push({
      method: "upsert",
      args: options !== undefined ? [values, options] : [values],
    });
    return this;
  }

  update(values: unknown) {
    this.q.op = "update";
    this.q.payload = values;
    this.q.calls.push({ method: "update", args: [values] });
    return this;
  }

  delete() {
    this.q.op = "delete";
    this.q.calls.push({ method: "delete", args: [] });
    return this;
  }

  eq(col: string, val: unknown) {
    this.q.filters.push({ type: "eq", col, val });
    this.q.calls.push({ method: "eq", args: [col, val] });
    return this;
  }

  neq(col: string, val: unknown) {
    this.q.filters.push({ type: "neq", col, val });
    this.q.calls.push({ method: "neq", args: [col, val] });
    return this;
  }

  gt(col: string, val: unknown) {
    this.q.filters.push({ type: "gt", col, val });
    this.q.calls.push({ method: "gt", args: [col, val] });
    return this;
  }

  gte(col: string, val: unknown) {
    this.q.filters.push({ type: "gte", col, val });
    this.q.calls.push({ method: "gte", args: [col, val] });
    return this;
  }

  lt(col: string, val: unknown) {
    this.q.filters.push({ type: "lt", col, val });
    this.q.calls.push({ method: "lt", args: [col, val] });
    return this;
  }

  lte(col: string, val: unknown) {
    this.q.filters.push({ type: "lte", col, val });
    this.q.calls.push({ method: "lte", args: [col, val] });
    return this;
  }

  is(col: string, val: unknown) {
    this.q.filters.push({ type: "is", col, val });
    this.q.calls.push({ method: "is", args: [col, val] });
    return this;
  }

  ilike(col: string, val: string) {
    this.q.filters.push({ type: "ilike", col, val });
    this.q.calls.push({ method: "ilike", args: [col, val] });
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.q.filters.push({ type: "in", col, vals: Array.isArray(vals) ? vals : [] });
    this.q.calls.push({ method: "in", args: [col, vals] });
    return this;
  }

  not(col: string, op: string, val: unknown) {
    this.q.filters.push({ type: "not", col, op, val });
    this.q.calls.push({ method: "not", args: [col, op, val] });
    return this;
  }

  order(col: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.q.orders.push({
      col,
      ascending: options?.ascending ?? true,
      nullsFirst: options?.nullsFirst,
    });
    this.q.calls.push({
      method: "order",
      args: options !== undefined ? [col, options] : [col],
    });
    return this;
  }

  limit(count: number) {
    this.q.limitCount = count;
    this.q.calls.push({ method: "limit", args: [count] });
    return this;
  }

  single() {
    this.q.terminator = "single";
    this.q.calls.push({ method: "single", args: [] });
    return runQuery(this.realClient, this.q);
  }

  maybeSingle() {
    this.q.terminator = "maybeSingle";
    this.q.calls.push({ method: "maybeSingle", args: [] });
    return runQuery(this.realClient, this.q);
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return runQuery(this.realClient, this.q).then(onfulfilled, onrejected);
  }
}

function createRealClientIfConfigured(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  try {
    return createClient(cfg.url, cfg.key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const timeoutSignal = AbortSignal.timeout(5000);
          const signal = init?.signal
            ? AbortSignal.any([init.signal, timeoutSignal])
            : timeoutSignal;
          return fetch(input, { ...init, signal });
        },
      },
    });
  } catch {
    return null;
  }
}

export function getCurrentStorageMode(): StorageMode {
  const state = getState();
  if (!getSupabaseConfig()) {
    return isLocalFallbackAllowed() ? "local-dev-fallback" : "unavailable";
  }
  return state.lastMode;
}

export function getStorageStatus(): {
  mode: StorageMode;
  durable: boolean;
  localFallbackAllowed: boolean;
  configured: boolean;
} {
  const configured = Boolean(getSupabaseConfig());
  const localFallbackAllowed = isLocalFallbackAllowed();
  const mode = getCurrentStorageMode();
  return {
    mode,
    durable: mode === "supabase",
    localFallbackAllowed,
    configured,
  };
}

export function resetSupabaseConnectionState() {
  const state = getState();
  state.fallbackUntil = 0;
  state.dnsOk = null;
  state.dnsCheckedAt = 0;
  state.lastCheckedUrl = "";
  state.warnedOnce = false;
  state.lastOutageReason = null;
  state.lastMode = getSupabaseConfig()
    ? "supabase"
    : isLocalFallbackAllowed()
      ? "local-dev-fallback"
      : "unavailable";
}

export async function checkSupabaseHealth(): Promise<{
  mode: StorageMode;
  durable: boolean;
  configured: boolean;
}> {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    const mode: StorageMode = isLocalFallbackAllowed() ? "local-dev-fallback" : "unavailable";
    return { mode, durable: false, configured: false };
  }
  const state = getState();
  state.dnsCheckedAt = 0;
  const reachable = await checkSupabaseReachable(state);
  const mode: StorageMode = reachable
    ? "supabase"
    : isLocalFallbackAllowed()
      ? "local-dev-fallback"
      : "unavailable";
  state.lastMode = mode;
  return { mode, durable: mode === "supabase", configured: true };
}

export function supabaseAdmin(): SupabaseClient {
  const realClient = createRealClientIfConfigured();
  const proxy = {
    from(table: string) {
      return new ResilientQueryBuilder(realClient, table);
    },
  };
  return proxy as unknown as SupabaseClient;
}
