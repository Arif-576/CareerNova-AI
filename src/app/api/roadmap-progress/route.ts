import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildJourneyLevels,
  evaluateCompletionAward,
  type JourneyCompletionRecord,
} from "@/lib/journey-roadmap";
import { buildMentorSynthesis, fetchFullCareerContext } from "@/lib/mentor-context";
import { recordProductEvent } from "@/lib/product-events";
import { apiDatabaseErrorResponse } from "@/lib/server-error";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";

const completeTaskSchema = z.object({
  taskKey: z.string().trim().min(2).max(120),
  level: z.number().int().min(1).max(5).optional(),
});

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const { data, error } = await db
      .from("roadmap_task_completions")
      .select("id,level,task_key,xp_awarded,completed_at")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false });

    if (error) throw error;

    const completions = (data || []) as (JourneyCompletionRecord & { id?: string })[];
    const uniqueKeys = new Set<string>();
    let totalBonusXp = 0;
    for (const row of completions) {
      if (!row?.task_key || uniqueKeys.has(row.task_key)) continue;
      uniqueKeys.add(row.task_key);
      totalBonusXp += Math.max(0, Number(row.xp_awarded) || 0);
    }

    const status = getStorageStatus();
    return NextResponse.json({
      completions,
      completedTaskKeys: [...uniqueKeys],
      totalBonusXp,
      storageMode: status.mode,
      durable: status.durable,
    });
  } catch (e) {
    return apiDatabaseErrorResponse("/api/roadmap-progress GET", e, "Could not load roadmap progress.");
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parsed = completeTaskSchema.parse(await req.json());
    const db = supabaseAdmin();

    // Load real workspace context so task lookup & XP amounts are server-authoritative.
    const ctx = await fetchFullCareerContext(db, userId);
    const currentSynthesis = buildMentorSynthesis(ctx);
    const existingRows = (ctx.completedRoadmapTasks || []) as JourneyCompletionRecord[];
    const existingKeys = new Set(existingRows.map((r) => r.task_key));

    const specs = buildJourneyLevels({
      targetRole: currentSynthesis.position.targetRole,
      topSkill: currentSynthesis.topSkill,
      topCourse: currentSynthesis.topCourse,
      topProjectTitle: currentSynthesis.topProject.title,
      topJobTitle: currentSynthesis.topJob.title,
      topJobCompany: currentSynthesis.topJob.company,
    });

    const award = evaluateCompletionAward({
      specs,
      existingKeys,
      taskKey: parsed.taskKey,
      levelNumber: parsed.level,
    });

    if (!award.ok) {
      return NextResponse.json({ error: award.error || "Invalid roadmap task." }, { status: 400 });
    }

    // Idempotent duplicate check: never award XP twice for the same task key.
    if (award.alreadyCompleted) {
      const existing = existingRows.find((r) => r.task_key === parsed.taskKey) || null;
      const status = getStorageStatus();
      return NextResponse.json({
        alreadyCompleted: true,
        xpAwarded: 0,
        completion: existing,
        completedTaskKeys: [...existingKeys],
        totalBonusXp: currentSynthesis.gamification.journey?.totalBonusXp ?? 0,
        gamification: currentSynthesis.gamification,
        storageMode: status.mode,
        durable: status.durable,
      });
    }

    const { data: inserted, error: insertError } = await db
      .from("roadmap_task_completions")
      .insert({
        user_id: userId,
        level: award.level,
        task_key: parsed.taskKey,
        xp_awarded: award.xpToAward,
        completed_at: new Date().toISOString(),
      })
      .select("id,level,task_key,xp_awarded,completed_at")
      .single();

    // Handle race condition where DB unique constraint catches a duplicate insert.
    if (insertError) {
      if (insertError.code === "23505") {
        const status = getStorageStatus();
        return NextResponse.json({
          alreadyCompleted: true,
          xpAwarded: 0,
          completion: null,
          completedTaskKeys: [...existingKeys],
          totalBonusXp: currentSynthesis.gamification.journey?.totalBonusXp ?? 0,
          gamification: currentSynthesis.gamification,
          storageMode: status.mode,
          durable: status.durable,
        });
      }
      throw insertError;
    }

    await recordProductEvent(db, userId, "feature_used", "/roadmap", "journey_task_completed");

    const updatedCompletions: JourneyCompletionRecord[] = [
      inserted as JourneyCompletionRecord,
      ...existingRows,
    ];
    const updatedSynthesis = buildMentorSynthesis({
      ...ctx,
      completedRoadmapTasks: updatedCompletions,
    });

    const prevStatus = currentSynthesis.gamification.journey?.levels.find((l) => l.level === award.level)?.status;
    const nextStatus = updatedSynthesis.gamification.journey?.levels.find((l) => l.level === award.level)?.status;
    const levelJustCompleted = prevStatus !== "completed" && nextStatus === "completed";

    const status = getStorageStatus();
    return NextResponse.json(
      {
        alreadyCompleted: false,
        xpAwarded: award.xpToAward,
        taskTitle: award.taskTitle,
        level: award.level,
        levelJustCompleted,
        completion: inserted,
        completedTaskKeys: updatedCompletions.map((r) => r.task_key),
        totalBonusXp: updatedSynthesis.gamification.journey?.totalBonusXp ?? 0,
        gamification: updatedSynthesis.gamification,
        storageMode: status.mode,
        durable: status.durable,
      },
      { status: 201 },
    );
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Invalid roadmap completion payload." }, { status: 400 });
    }
    return apiDatabaseErrorResponse(
      "/api/roadmap-progress POST",
      e,
      "Unable to save roadmap progress. Please retry.",
    );
  }
}
