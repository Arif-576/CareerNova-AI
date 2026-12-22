import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ACCOUNT_DELETION_USER_TABLES,
  ACCOUNT_EXPORT_TABLES,
  isDatabaseUnavailableError,
} from "@/lib/data-safety";
import { normalizeLanguage } from "@/lib/i18n";
import { apiDatabaseErrorResponse, logApiFailure } from "@/lib/server-error";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";

const DEFAULT_PRIVACY = { aiTrainingOptOut: true, publicProfile: false };
const DEFAULT_NOTIFICATIONS = { dailyMentorEmail: true, followUpReminders: true, weeklyReport: true };

const patchSchema = z.object({
  preferredLanguage: z.string().max(12).optional(),
  privacySettings: z
    .object({
      aiTrainingOptOut: z.boolean().optional(),
      publicProfile: z.boolean().optional(),
    })
    .optional(),
  notificationSettings: z
    .object({
      dailyMentorEmail: z.boolean().optional(),
      followUpReminders: z.boolean().optional(),
      weeklyReport: z.boolean().optional(),
    })
    .optional(),
});

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const { searchParams } = new URL(req.url);
    const isExport = searchParams.get("export") === "1";

    if (isExport) {
      const results = await Promise.all(
        ACCOUNT_EXPORT_TABLES.map((t) => {
          const query = db.from(t.table).select("*").eq("user_id", userId);
          return t.single ? query.maybeSingle() : query;
        }),
      );
      const [inviterRefs, inviteeRefs] = await Promise.all([
        db.from("referrals").select("*").eq("inviter_user_id", userId),
        db.from("referrals").select("*").eq("invitee_user_id", userId),
      ]);

      for (const r of [...results, inviterRefs, inviteeRefs]) {
        if (r.error) throw r.error;
      }

      const status = getStorageStatus();
      const payload: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        userId,
        storageMode: status.mode,
        durable: status.durable,
      };
      ACCOUNT_EXPORT_TABLES.forEach((t, idx) => {
        payload[t.key] = results[idx].data ?? (t.single ? null : []);
      });
      payload.referralsSent = inviterRefs.data || [];
      payload.referralsReceived = inviteeRefs.data || [];

      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="careernova-export.json"',
        },
      });
    }

    const { data, error } = await db
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;

    const status = getStorageStatus();
    return NextResponse.json({
      storageMode: status.mode,
      durable: status.durable,
      preferences: {
        preferredLanguage: normalizeLanguage(data?.preferred_language),
        privacySettings: { ...DEFAULT_PRIVACY, ...(data?.privacy_settings || {}) },
        notificationSettings: { ...DEFAULT_NOTIFICATIONS, ...(data?.notification_settings || {}) },
      },
    });
  } catch (e) {
    return apiDatabaseErrorResponse("/api/account GET", e, "Could not load account preferences.");
  }
}

export async function PATCH(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = patchSchema.parse(await req.json());
    const db = supabaseAdmin();
    const { data: existing, error: readError } = await db
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (readError) throw readError;

    const nextLang = body.preferredLanguage
      ? normalizeLanguage(body.preferredLanguage)
      : normalizeLanguage(existing?.preferred_language);
    const nextPrivacy = {
      ...DEFAULT_PRIVACY,
      ...(existing?.privacy_settings || {}),
      ...(body.privacySettings || {}),
    };
    const nextNotifications = {
      ...DEFAULT_NOTIFICATIONS,
      ...(existing?.notification_settings || {}),
      ...(body.notificationSettings || {}),
    };

    const { error } = await db.from("user_preferences").upsert(
      {
        user_id: userId,
        preferred_language: nextLang,
        privacy_settings: nextPrivacy,
        notification_settings: nextNotifications,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    if (error) throw error;

    const status = getStorageStatus();
    return NextResponse.json({
      storageMode: status.mode,
      durable: status.durable,
      preferences: {
        preferredLanguage: nextLang,
        privacySettings: nextPrivacy,
        notificationSettings: nextNotifications,
      },
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Invalid preference values." }, { status: 400 });
    }
    return apiDatabaseErrorResponse("/api/account PATCH", e, "Could not save preferences.");
  }
}

export async function DELETE() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();

    // Delete from all user_id-scoped tables (includes roadmap_task_completions, referrals, analytics, etc.).
    const tableDeletes = ACCOUNT_DELETION_USER_TABLES.map((table) =>
      db
        .from(table)
        .delete()
        .eq("user_id", userId)
        .then((res) => ({ table, error: res.error })),
    );

    const referralDeletes = [
      db
        .from("referrals")
        .delete()
        .eq("inviter_user_id", userId)
        .then((res) => ({ table: "referrals(inviter)", error: res.error })),
      db
        .from("referrals")
        .delete()
        .eq("invitee_user_id", userId)
        .then((res) => ({ table: "referrals(invitee)", error: res.error })),
    ];

    const outcomes = await Promise.all([...tableDeletes, ...referralDeletes]);
    const failures = outcomes.filter((o) => Boolean(o.error));

    if (failures.length > 0) {
      const anyUnavailable = failures.some((f) => isDatabaseUnavailableError(f.error));
      const requestId = logApiFailure("/api/account DELETE", failures[0].error);
      return NextResponse.json(
        {
          deleted: false,
          error: anyUnavailable
            ? "Unable to delete account right now. Database is unavailable — please retry."
            : "Could not remove all account records. Please retry before deleting your sign-in.",
          failedTables: failures.map((f) => f.table),
          code: anyUnavailable ? "DB_UNAVAILABLE" : "PARTIAL_DELETE_FAILURE",
          requestId,
        },
        { status: anyUnavailable ? 503 : 500 },
      );
    }

    let authDeleted = false;
    try {
      const client = await clerkClient();
      await client.users.deleteUser(userId);
      authDeleted = true;
    } catch (clerkErr) {
      logApiFailure("/api/account DELETE clerk", clerkErr);
    }

    const status = getStorageStatus();
    return NextResponse.json({
      deleted: true,
      authDeleted,
      storageMode: status.mode,
      durable: status.durable,
      deletedTables: outcomes.length,
    });
  } catch (e) {
    return apiDatabaseErrorResponse("/api/account DELETE", e, "Could not delete account.");
  }
}
