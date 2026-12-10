import { logApiFailure } from "@/lib/server-error";
import { buildMentorSynthesis, fetchFullCareerContext } from "@/lib/mentor-context";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = supabaseAdmin();
    const [ctx, assessmentsRes] = await Promise.all([
      fetchFullCareerContext(db, userId),
      db.from("career_assessments").select("kind,result,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
    ]);

    if (assessmentsRes.error && assessmentsRes.error.code !== "42P01") {
      throw assessmentsRes.error;
    }

    const analysis = assessmentsRes.data?.find((x: any) => x.kind === "analysis")?.result;
    const matches = assessmentsRes.data?.find((x: any) => x.kind === "matches")?.result?.matches || [];
    const synthesis = buildMentorSynthesis(ctx);
    const profile = ctx.profile;

    const readiness = analysis?.careerReadiness ?? synthesis.position.careerScore;
    const skills = analysis?.skillsScore ?? Math.min(92, Math.max(50, 48 + (profile?.skills?.length || 0) * 6));
    const resume = ctx.latestResumeScore;
    const interviewScore = synthesis.position.interviewAverage;

    const tasks = [
      ...(profile?.dream_career ? [] : [{ title: "Add the career you’re aiming for", href: "/profile", tag: "PROFILE" }]),
      ...(!analysis ? [{ title: "Get your personalized career snapshot", href: "/career", tag: "CAREER" }] : []),
      ...(resume === null ? [{ title: "Review your resume for a role", href: "/resume", tag: "RESUME" }] : []),
      ...(interviewScore === null ? [{ title: "Practice one interview answer", href: "/interview", tag: "PRACTICE" }] : []),
      ...(!ctx.goals.length ? [{ title: "Set a career goal", href: "/goals", tag: "GOAL" }] : []),
    ].slice(0, 3);

    const latestRoadmap = ctx.roadmaps[0];
    const milestones = Array.isArray(latestRoadmap?.roadmap?.milestones) ? latestRoadmap.roadmap.milestones : [];
    const taskCount = milestones.reduce((sum: number, m: any) => sum + (Array.isArray(m.tasks) ? m.tasks.length : 0), 0);

    const completedLearning = ctx.memories
      .filter((m) => String(m.title || "").startsWith("Completed "))
      .slice(0, 4);

    return NextResponse.json({
      profile,
      metrics: [
        { title: "Career readiness", score: readiness, delta: analysis ? "From your latest analysis" : synthesis.position.stageLabel, tone: "blue" },
        { title: "Skills alignment", score: skills, delta: `Next focus: ${synthesis.topSkill}`, tone: "green" },
        { title: "Resume health", score: resume, delta: resume === null ? "Review your resume" : "Latest resume review", tone: "violet" },
        { title: "Interview readiness", score: interviewScore, delta: interviewScore === null ? "Practice an answer" : "Latest practice session", tone: "amber" },
      ],
      tasks,
      goals: ctx.goals,
      matches,
      savedJobs: ctx.savedJobs.slice(0, 4),
      roadmapProgress: latestRoadmap
        ? {
            goal: latestRoadmap.goal || latestRoadmap.roadmap?.goal || "",
            horizon: latestRoadmap.horizon || "90 days",
            milestoneCount: milestones.length,
            taskCount,
          }
        : null,
      interviewSummary: {
        sessions: ctx.interviews.length,
        latestScore: interviewScore,
      },
      completedLearning,
      mentorSynthesis: synthesis,
    });
  } catch (e) {
    const requestId = logApiFailure("/api/dashboard", e);
    return NextResponse.json({ error: "Could not load your dashboard. Please try again.", requestId }, { status: 500 });
  }
}
