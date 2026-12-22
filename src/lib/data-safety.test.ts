import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  ACCOUNT_DELETION_USER_TABLES,
  computeNewCompletionsForReconnect,
  DB_UNAVAILABLE_CODE,
  findUniqueConstraintViolation,
  isLocalFallbackAllowed,
  isNetworkOutageError,
  normalizeCourseCompletionTitle,
} from "./data-safety";
import {
  getStorageStatus,
  resetSupabaseConnectionState,
  supabaseAdmin,
} from "./supabase-server";

const FALLBACK_FILE = path.join("/tmp", "careernova-local-db.json");

const ORIGINAL_ENV = {
  NODE_ENV: process.env.NODE_ENV,
  VERCEL: process.env.VERCEL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  CAREERNOVA_ALLOW_LOCAL_FALLBACK: process.env.CAREERNOVA_ALLOW_LOCAL_FALLBACK,
};

function restoreEnv() {
  for (const [k, v] of Object.entries(ORIGINAL_ENV)) {
    if (v === undefined) delete (process.env as Record<string, string | undefined>)[k];
    else (process.env as Record<string, string | undefined>)[k] = v;
  }
  resetSupabaseConnectionState();
}

function resetFallbackMemory() {
  const g = globalThis as typeof globalThis & { __careernovaSupabaseFallback?: unknown };
  delete g.__careernovaSupabaseFallback;
  try {
    if (fs.existsSync(FALLBACK_FILE)) fs.unlinkSync(FALLBACK_FILE);
  } catch {
    // ignore
  }
}

test("isLocalFallbackAllowed forbids temporary storage in production and on Vercel", () => {
  assert.equal(isLocalFallbackAllowed({ NODE_ENV: "production" }), false);
  assert.equal(isLocalFallbackAllowed({ NODE_ENV: "development", VERCEL: "1" }), false);
  assert.equal(
    isLocalFallbackAllowed({ NODE_ENV: "production", VERCEL: "1", CAREERNOVA_ALLOW_LOCAL_FALLBACK: "1" }),
    false,
  );
  assert.equal(isLocalFallbackAllowed({ NODE_ENV: "development" }), true);
  assert.equal(
    isLocalFallbackAllowed({ NODE_ENV: "production", CAREERNOVA_ALLOW_LOCAL_FALLBACK: "1" }),
    true,
  );
});

test("isNetworkOutageError separates real outages from schema, constraint, and auth errors", () => {
  assert.equal(isNetworkOutageError({ code: "ENOTFOUND", message: "getaddrinfo ENOTFOUND db.supabase.co" }), true);
  assert.equal(isNetworkOutageError(new TypeError("fetch failed")), true);
  assert.equal(isNetworkOutageError({ code: DB_UNAVAILABLE_CODE, message: "unavailable" }), true);

  // Schema/constraint/auth errors MUST fail loudly instead of triggering fallback.
  assert.equal(isNetworkOutageError({ code: "42P01", message: "relation does not exist" }), false);
  assert.equal(isNetworkOutageError({ code: "42703", message: "column does not exist" }), false);
  assert.equal(isNetworkOutageError({ code: "PGRST204", message: "column not found in schema cache" }), false);
  assert.equal(isNetworkOutageError({ code: "PGRST205", message: "table not found in schema cache" }), false);
  assert.equal(isNetworkOutageError({ code: "PGRST301", message: "JWT expired" }), false);
  assert.equal(isNetworkOutageError({ code: "23505", message: "duplicate key value" }), false);
});

test("production runtime fails closed with DB_UNAVAILABLE and never writes /tmp fallback", async () => {
  resetFallbackMemory();
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    delete process.env.VERCEL;
    delete process.env.CAREERNOVA_ALLOW_LOCAL_FALLBACK;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetSupabaseConnectionState();

    const db = supabaseAdmin();
    const res = await db
      .from("roadmap_task_completions")
      .insert({ user_id: "user_prod_a", level: 1, task_key: "l1-t1", xp_awarded: 40 })
      .select()
      .single();

    assert.equal(res.data, null);
    assert.ok(res.error);
    assert.equal(res.error.code, DB_UNAVAILABLE_CODE);
    assert.equal(fs.existsSync(FALLBACK_FILE), false);
    assert.equal(getStorageStatus().durable, false);
    assert.equal(getStorageStatus().mode, "unavailable");
  } finally {
    restoreEnv();
    resetFallbackMemory();
  }
});

test("local dev fallback enforces user isolation, unique XP awards, and wipes on /tmp loss", async () => {
  resetFallbackMemory();
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.VERCEL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetSupabaseConnectionState();

    const db = supabaseAdmin();

    // User A inserts roadmap task completion
    const first = await db
      .from("roadmap_task_completions")
      .insert({ user_id: "user_a", level: 1, task_key: "l1-profile", xp_awarded: 50 })
      .select()
      .single();
    assert.equal(first.error, null);
    assert.equal(first.data?.xp_awarded, 50);

    // Duplicate insert for User A MUST fail with 23505 (no duplicate XP)
    const dup = await db
      .from("roadmap_task_completions")
      .insert({ user_id: "user_a", level: 1, task_key: "l1-profile", xp_awarded: 50 })
      .select()
      .single();
    assert.equal(dup.data, null);
    assert.equal(dup.error?.code, "23505");

    // User B CAN complete the same task key independently (user isolation)
    const userB = await db
      .from("roadmap_task_completions")
      .insert({ user_id: "user_b", level: 1, task_key: "l1-profile", xp_awarded: 50 })
      .select()
      .single();
    assert.equal(userB.error, null);

    // User A queries see ONLY User A rows; User B update/delete cannot touch User A
    const readA = await db.from("roadmap_task_completions").select("*").eq("user_id", "user_a");
    assert.equal((readA.data || []).length, 1);
    assert.equal((readA.data || [])[0].user_id, "user_a");

    await db.from("goals").insert({ user_id: "user_a", title: "User A goal", category: "Get a job", progress: 10 });
    const goalB = await db
      .from("goals")
      .update({ progress: 99 })
      .eq("user_id", "user_b")
      .eq("title", "User A goal")
      .select();
    assert.equal((goalB.data || []).length, 0);

    // Simulate cold start + ephemeral /tmp deletion -> data does NOT survive!
    assert.equal(fs.existsSync(FALLBACK_FILE), true);
    resetFallbackMemory();
    const afterWipe = await db.from("roadmap_task_completions").select("*").eq("user_id", "user_a");
    assert.equal((afterWipe.data || []).length, 0);
  } finally {
    restoreEnv();
    resetFallbackMemory();
  }
});

test("account deletion list covers every user-owned table and leaves other users intact", async () => {
  const expectedUserTables = [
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
  ];
  for (const t of expectedUserTables) {
    assert.ok(
      (ACCOUNT_DELETION_USER_TABLES as readonly string[]).includes(t),
      `Missing table in ACCOUNT_DELETION_USER_TABLES: ${t}`,
    );
  }

  resetFallbackMemory();
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "test";
    delete process.env.VERCEL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetSupabaseConnectionState();

    const db = supabaseAdmin();
    for (const table of ACCOUNT_DELETION_USER_TABLES) {
      await db.from(table).insert({
        user_id: "user_delete",
        task_key: "t-del",
        code: "code_del_1234567890",
        mission_date: "2026-12-21",
        mission_key: "m1",
        week_start: "2026-12-21",
      });
      await db.from(table).insert({
        user_id: "user_keep",
        task_key: "t-keep",
        code: "code_keep_1234567890",
        mission_date: "2026-12-21",
        mission_key: "m1",
        week_start: "2026-12-21",
      });
    }
    await db.from("referrals").insert({ inviter_user_id: "user_delete", invitee_user_id: "user_x", code: "c1" });
    await db.from("referrals").insert({ inviter_user_id: "user_keep", invitee_user_id: "user_y", code: "c2" });

    // Execute account deletion queries for user_delete
    for (const table of ACCOUNT_DELETION_USER_TABLES) {
      await db.from(table).delete().eq("user_id", "user_delete");
    }
    await db.from("referrals").delete().eq("inviter_user_id", "user_delete");
    await db.from("referrals").delete().eq("invitee_user_id", "user_delete");

    for (const table of ACCOUNT_DELETION_USER_TABLES) {
      const delCheck = await db.from(table).select("*").eq("user_id", "user_delete");
      const keepCheck = await db.from(table).select("*").eq("user_id", "user_keep");
      assert.equal((delCheck.data || []).length, 0, `Residual data left in ${table} for deleted user`);
      assert.equal((keepCheck.data || []).length, 1, `Other user data affected in ${table}`);
    }
    const refDel = await db.from("referrals").select("*").eq("inviter_user_id", "user_delete");
    const refKeep = await db.from("referrals").select("*").eq("inviter_user_id", "user_keep");
    assert.equal((refDel.data || []).length, 0);
    assert.equal((refKeep.data || []).length, 1);
  } finally {
    restoreEnv();
    resetFallbackMemory();
  }
});

test("unique constraint enforcement covers profiles, referral_codes, missions, weekly_reports, and referrals", () => {
  assert.deepEqual(
    findUniqueConstraintViolation("profiles", [{ user_id: "u1" }], { user_id: "u1" }),
    ["user_id"],
  );
  assert.deepEqual(
    findUniqueConstraintViolation("referral_codes", [{ user_id: "u1", code: "abc" }], { user_id: "u2", code: "abc" }),
    ["code"],
  );
  assert.deepEqual(
    findUniqueConstraintViolation("referrals", [{ invitee_user_id: "u2" }], { invitee_user_id: "u2" }),
    ["invitee_user_id"],
  );
  assert.deepEqual(
    findUniqueConstraintViolation(
      "daily_missions",
      [{ user_id: "u1", mission_date: "2026-12-21", mission_key: "k1" }],
      { user_id: "u1", mission_date: "2026-12-21", mission_key: "k1" },
    ),
    ["user_id", "mission_date", "mission_key"],
  );
  assert.deepEqual(
    findUniqueConstraintViolation(
      "weekly_reports",
      [{ user_id: "u1", week_start: "2026-12-21" }],
      { user_id: "u1", week_start: "2026-12-21" },
    ),
    ["user_id", "week_start"],
  );
  assert.equal(
    findUniqueConstraintViolation(
      "roadmap_task_completions",
      [{ user_id: "u1", task_key: "k1" }],
      { user_id: "u2", task_key: "k1" },
    ),
    null,
  );
});

test("reconnect reconciliation skips existing cloud completions and duplicates", () => {
  const cloud = [
    { user_id: "u1", task_key: "l1-a", completed_at: "2026-12-20T00:00:00Z" },
    { user_id: "u2", task_key: "l1-b", completed_at: "2026-12-20T00:00:00Z" },
  ];
  const local = [
    { user_id: "u1", task_key: "l1-a", completed_at: "2026-12-21T00:00:00Z" },
    { user_id: "u1", task_key: "l1-b", completed_at: "2026-12-21T00:00:00Z" },
    { user_id: "u1", task_key: "l1-b", completed_at: "2026-12-21T01:00:00Z" },
  ];
  const toInsert = computeNewCompletionsForReconnect(local, cloud);
  assert.equal(toInsert.length, 1);
  assert.equal(toInsert[0].user_id, "u1");
  assert.equal(toInsert[0].task_key, "l1-b");
});

test("course completion title normalization prevents duplicate completion memories", () => {
  assert.equal(
    normalizeCourseCompletionTitle("Completed   React for  Beginners "),
    normalizeCourseCompletionTitle("completed react for beginners"),
  );
});
