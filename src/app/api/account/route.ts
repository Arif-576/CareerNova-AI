import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeLanguage } from "@/lib/i18n";
import { logApiFailure } from "@/lib/server-error";
import { supabaseAdmin } from "@/lib/supabase-server";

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
      const [profile, goals, apps, memories, contacts, offers, interviews, roadmaps, resumes, prefs] =
        await Promise.all([
          db.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
          db.from("goals").select("*").eq("user_id", userId),
          db.from("job_applications").select("*").eq("user_id", userId),
          db.from("career_memories").select("*").eq("user_id", userId),
          db.from("career_contacts").select("*").eq("user_id", userId),
          db.from("offers").select("*").eq("user_id", userId),
          db.from("interview_sessions").select("*").eq("user_id", userId),
          db.from("roadmaps").select("*").eq("user_id", userId),
          db.from("resume_reviews").select("*").eq("user_id", userId),
          db.from("user_preferences").select("*").eq("user_id", userId).maybeSingle(),
        ]);

      const payload = {
        exportedAt: new Date().toISOString(),
        userId,
        profile: profile.data || null,
        preferences: prefs.data || null,
        goals: goals.data || [],
        applications: apps.data || [],
        memories: memories.data || [],
        contacts: contacts.data || [],
        offers: offers.data || [],
        interviews: interviews.data || [],
        roadmaps: roadmaps.data || [],
        resumeReviews: resumes.data || [],
      };

      return new NextResponse(JSON.stringify(payload, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="careernova-export.json"',
        },
      });
    }

    const { data } = await db
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    return NextResponse.json({
      preferences: {
        preferredLanguage: normalizeLanguage(data?.preferred_language),
        privacySettings: { ...DEFAULT_PRIVACY, ...(data?.privacy_settings || {}) },
        notificationSettings: { ...DEFAULT_NOTIFICATIONS, ...(data?.notification_settings || {}) },
      },
    });
  } catch (e) {
    const requestId = logApiFailure("/api/account GET", e);
    return NextResponse.json({ error: "Could not load account preferences.", requestId }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = patchSchema.parse(await req.json());
    const db = supabaseAdmin();
    const { data: existing } = await db
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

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

    return NextResponse.json({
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
    const requestId = logApiFailure("/api/account PATCH", e);
    return NextResponse.json({ error: "Could not save preferences.", requestId }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const tables = [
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
    ];

    await Promise.allSettled(tables.map((t) => db.from(t).delete().eq("user_id", userId)));

    try {
      const client = await clerkClient();
      await client.users.deleteUser(userId);
    } catch {
      // Allow local/sandbox accounts to clear cleanly even if Clerk management fails
    }

    return NextResponse.json({ deleted: true });
  } catch (e) {
    const requestId = logApiFailure("/api/account DELETE", e);
    return NextResponse.json({ error: "Could not delete account.", requestId }, { status: 500 });
  }
}
