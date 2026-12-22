import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { normalizeCourseCompletionTitle } from "@/lib/data-safety";
import { LEARNING_CATALOG } from "@/lib/learning-catalog";
import { apiDatabaseErrorResponse } from "@/lib/server-error";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const [profileRes, appsRes, goalsRes, memoriesRes] = await Promise.all([
      db.from("profiles").select("dream_career,skills,interests").eq("user_id", userId).maybeSingle(),
      db.from("job_applications").select("company,role_title,fit_report").eq("user_id", userId).not("status", "in", "(rejected,withdrawn)"),
      db.from("goals").select("title,category").eq("user_id", userId).order("created_at", { ascending: false }).limit(8),
      db.from("career_memories").select("id,title,detail,created_at").eq("user_id", userId).eq("category", "achievement").order("created_at", { ascending: false }).limit(100),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (appsRes.error) throw appsRes.error;
    if (goalsRes.error) throw goalsRes.error;
    if (memoriesRes.error) throw memoriesRes.error;

    const gapTerms: { term: string; roles: string[] }[] = [];
    const gapMap = new Map<string, Set<string>>();

    for (const app of appsRes.data || []) {
      const reqs = Array.isArray(app.fit_report?.requirements) ? app.fit_report.requirements : [];
      for (const req of reqs) {
        if (req?.gap && req?.requirement) {
          const key = String(req.requirement).toLowerCase();
          if (!gapMap.has(key)) gapMap.set(key, new Set());
          gapMap.get(key)!.add(`${app.role_title} (${app.company})`);
        }
      }
    }
    for (const [term, roles] of gapMap.entries()) {
      gapTerms.push({ term, roles: [...roles] });
    }

    const goalTerms = (goalsRes.data || []).map((g: any) => String(g.title || "").toLowerCase()).filter(Boolean);
    const targetJobsContext = (appsRes.data || [])
      .map((a: any) => `${a.role_title || ""} ${a.company || ""}`.toLowerCase())
      .join(" ");
    const profileContext = `${profileRes.data?.dream_career || ""} ${(Array.isArray(profileRes.data?.skills) ? profileRes.data.skills.join(" ") : "")} ${(Array.isArray(profileRes.data?.interests) ? profileRes.data.interests.join(" ") : "")} ${goalTerms.join(" ")} ${targetJobsContext}`.toLowerCase();

    const ranked = LEARNING_CATALOG.map((item) => {
      let score = 0;
      const matchedGaps: string[] = [];
      for (const g of gapTerms) {
        if (item.keywords.some((kw) => g.term.includes(kw) || kw.includes(g.term.split(" ")[0]))) {
          score += 3 * g.roles.length;
          matchedGaps.push(g.term);
        }
      }
      const matchesGoal = goalTerms.some((gt) => item.keywords.some((kw) => gt.includes(kw)));
      const matchesTargetJob = item.keywords.some((kw) => targetJobsContext.includes(kw));
      const matchesProfile = item.keywords.some((kw) => profileContext.includes(kw));

      if (matchesGoal) score += 3;
      if (matchesTargetJob) score += 2;
      if (matchesProfile) score += 2;

      const reason = matchedGaps.length
        ? `Closes skill gap: ${matchedGaps.slice(0, 2).join(", ")}`
        : matchesTargetJob
          ? "Supports your target jobs"
          : matchesGoal
            ? "Supports your active career goals"
            : matchesProfile && profileRes.data?.dream_career
              ? `Aligned with ${profileRes.data.dream_career}`
              : "";

      const expectedHiringImpact = matchedGaps.length
        ? `Directly lifts job match and ATS readiness for ${gapTerms[0]?.roles[0] || profileRes.data?.dream_career || "your target roles"}.`
        : item.expectedHiringImpact;

      return { ...item, relevanceScore: score, matchReason: reason, expectedHiringImpact };
    }).sort((a, b) => b.relevanceScore - a.relevanceScore);

    const completedRows = (memoriesRes.data || [])
      .filter((m: any) => String(m.title || "").startsWith("Completed "));
    const uniqueCompletedMap = new Map<string, any>();
    for (const row of completedRows) {
      const key = normalizeCourseCompletionTitle(String(row.title || ""));
      if (!uniqueCompletedMap.has(key)) uniqueCompletedMap.set(key, row);
    }
    const recentCompleted = [...uniqueCompletedMap.values()];
    const status = getStorageStatus();

    return NextResponse.json({
      resources: ranked,
      gapCount: gapTerms.length,
      goalCount: goalTerms.length,
      dreamCareer: profileRes.data?.dream_career || "",
      recentCompleted,
      completedCourseTitles: [...uniqueCompletedMap.keys()],
      storageMode: status.mode,
      durable: status.durable,
    });
  } catch (e) {
    return apiDatabaseErrorResponse("/api/learning/recommendations", e, "Could not load recommendations.");
  }
}
