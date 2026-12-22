import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { careerSystem, generateCareerJson } from "@/lib/ai";
import { aiLanguageInstruction, languageBadgeNote, normalizeLanguage } from "@/lib/i18n";
import { CURATED_JOBS, scoreJobAgainstProfile } from "@/lib/job-matcher";
import { LEARNING_CATALOG } from "@/lib/learning-catalog";
import { recordProductEvent } from "@/lib/product-events";
import { apiDatabaseErrorResponse } from "@/lib/server-error";
import { getStorageStatus, supabaseAdmin } from "@/lib/supabase-server";

const memorySchema = z.object({
  category: z.enum(["achievement", "story", "strength"]).default("achievement"),
  title: z.string().trim().min(1).max(160),
  detail: z.string().trim().min(1).max(2000),
  evidence: z.string().max(400).optional(),
});

const schema = z.object({
  name: z.string().trim().min(1, "Please add your name.").max(100),
  age: z.preprocess((v) => (v === "" || v === undefined || v === null ? null : Number(v)), z.number().int().min(13).max(120).nullable()).optional(),
  country: z.string().trim().max(100).optional().default(""),
  education: z.string().trim().max(120).optional().default(""),
  currentRole: z.string().trim().max(160).optional().default(""),
  experience: z.string().trim().max(80).optional().default(""),
  dreamCareer: z.string().trim().min(1, "Please add your target role.").max(200),
  skills: z.array(z.string().trim().max(80)).max(40).optional().default([]),
  interests: z.array(z.string().trim().max(120)).max(30).optional().default([]),
  weeklyHours: z.number().int().min(1).max(60).optional().default(5),
  lang: z.string().max(12).optional(),
  memories: z.array(memorySchema).max(5).optional().default([]),
});

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = schema.parse(await req.json());
    const lang = normalizeLanguage(body.lang);
    const db = supabaseAdmin();

    // 1. Save profile
    const { error: profileError } = await db
      .from("profiles")
      .upsert(
        {
          user_id: userId,
          display_name: body.name,
          age: body.age ?? null,
          country: body.country,
          education: body.education,
          current_role: body.currentRole,
          experience: body.experience,
          dream_career: body.dreamCareer,
          skills: body.skills,
          interests: body.interests,
          weekly_hours: body.weeklyHours,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    if (profileError) throw profileError;

    // 2. Save starter Career Memories if extracted
    if (body.memories.length) {
      await Promise.allSettled(
        body.memories.map((m) =>
          db.from("career_memories").insert({
            user_id: userId,
            category: m.category,
            title: m.title,
            detail: m.detail,
            evidence: m.evidence || "Added during onboarding",
            tags: [],
            pinned: false,
          }),
        ),
      );
    }

    // 3. Score top matched jobs & courses immediately
    const scoredJobs = CURATED_JOBS.map((job) =>
      scoreJobAgainstProfile(job, {
        skills: body.skills,
        dreamCareer: body.dreamCareer,
        currentRole: body.currentRole,
        memoryText: body.memories.map((m) => `${m.title} ${m.detail}`).join(" "),
      }),
    )
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 4);

    const recommendedSkills = [
      ...new Set(scoredJobs.flatMap((j) => j.missingSkills)),
    ].slice(0, 5);

    const contextStr = `${body.dreamCareer} ${body.skills.join(" ")} ${recommendedSkills.join(" ")}`.toLowerCase();
    const recommendedCourses = [...LEARNING_CATALOG]
      .map((c) => {
        const hits = c.keywords.filter((k) => contextStr.includes(k)).length;
        return { ...c, score: hits };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const careerScore = Math.min(
      92,
      Math.max(54, Math.round(52 + body.skills.length * 4 + body.memories.length * 5 + (body.currentRole ? 6 : 0))),
    );
    const skillsScore = Math.min(94, Math.max(50, Math.round(48 + body.skills.length * 5)));

    let plan30Days = [
      `Week 1: Audit top 3 "${body.dreamCareer}" postings & close ${recommendedSkills[0] || "key portfolio gap"}.`,
      "Week 2: Publish 1 proof project and tailor resume bullets in Resume Studio.",
      "Week 3: Send 5 warm outreach notes and apply to top 3 high-match remote roles.",
      "Week 4: Run 3 timed STAR interview drills in Interview Simulator.",
    ];
    let roadmap90Days = {
      goal: `${languageBadgeNote(lang)}Transition confidently into ${body.dreamCareer} in 90 days (${body.weeklyHours} hrs/week)`,
      horizon: "90 days",
      milestones: [
        {
          title: `Month 1 (Days 1–30): Proof & ${recommendedSkills[0] || "Core Skill"} Sprint`,
          period: "Days 1–30",
          why: "Establishes high-signal portfolio evidence before mass applications.",
          tasks: [
            { title: "Save 3 quantified wins in Career Memory", description: "Capture outcomes and metrics from prior work.", minutes: 25, deliverable: "3 proof items" },
            { title: `Complete ${recommendedCourses[0]?.title || "core skill project"}`, description: "Close your #1 job requirement gap.", minutes: 90, deliverable: "Portfolio artifact" },
          ],
        },
        {
          title: "Month 2 (Days 31–60): Targeted Remote Outreach & Applications",
          period: "Days 31–60",
          why: "Combines 80%+ match applications with warm referral intros.",
          tasks: [
            { title: "Apply to top 5 matched roles", description: "Tailor resume keywords via Resume Studio.", minutes: 45, deliverable: "5 tailored submissions" },
            { title: "Warm network follow-ups", description: "Message 3 alumni or hiring managers in Network CRM.", minutes: 30, deliverable: "3 warm threads" },
          ],
        },
        {
          title: "Month 3 (Days 61–90): Interview Mastery & Offer Calibration",
          period: "Days 61–90",
          why: "Converts final-round interviews into strong offers.",
          tasks: [
            { title: "Voice STAR & role-fit simulations", description: "Complete 4 scored rounds in Interview Simulator.", minutes: 60, deliverable: "Interview readiness 85+" },
            { title: "Negotiate compensation terms", description: "Benchmark total comp and prepare counter-offer.", minutes: 30, deliverable: "Offer playbook" },
          ],
        },
      ],
      firstStep: `Open your #1 match (${scoredJobs[0]?.title}) and tailor your resume bullets today.`,
    };

    const aiJson = await generateCareerJson<Record<string, any>>({
      systemPrompt:
        careerSystem +
        aiLanguageInstruction(lang) +
        " Return concise JSON for instant 1-minute onboarding.",
      userPrompt: `User: ${body.name}, Role: ${body.currentRole}, Target: ${body.dreamCareer}, Skills: ${body.skills.join(", ")}, Weekly hrs: ${body.weeklyHours}. Return JSON {plan30Days:string[4], summary:string}.`,
      temperature: 0.35,
      thinkingLevel: "low",
    });
    if (aiJson) {
      if (Array.isArray(aiJson.plan30Days) && aiJson.plan30Days.length >= 3) {
        plan30Days = aiJson.plan30Days.slice(0, 4).map(String);
      }
      if (typeof aiJson.summary === "string" && aiJson.summary.trim()) {
        roadmap90Days.goal = aiJson.summary.trim();
      }
    }

    // 4. Persist assessments, roadmaps, and starter goals
    const coreWrites = await Promise.all([
      db.from("career_assessments").insert({
        user_id: userId,
        kind: "analysis",
        result: {
          summary: `${languageBadgeNote(lang)}Readiness for ${body.dreamCareer}: ${careerScore}/100. Focus first on ${recommendedSkills.slice(0, 2).join(", ") || "quantified evidence"}.`,
          careerReadiness: careerScore,
          skillsScore,
          strengths: body.skills.slice(0, 4),
          gaps: recommendedSkills,
          opportunities: scoredJobs.map((j) => `${j.title} at ${j.company} (${j.matchScore}% match)`),
          risks: ["Cold applying without tailoring keywords"],
          actions: [{ title: plan30Days[0], reason: "Fastest 30-day momentum", priority: "High" }],
        },
      }),
      db.from("career_assessments").insert({
        user_id: userId,
        kind: "matches",
        result: {
          matches: scoredJobs.map((j) => ({
            title: j.title,
            score: j.matchScore,
            salary: j.location,
            difficulty: "Intermediate",
            skills: j.tags.slice(0, 4),
            description: `${j.company} · ${j.resumeMatch}% resume match`,
          })),
        },
      }),
      db.from("roadmaps").insert({
        user_id: userId,
        goal: body.dreamCareer,
        horizon: "30 days",
        roadmap: {
          goal: `30-day launch plan for ${body.dreamCareer}`,
          horizon: "30 days",
          milestones: [
            {
              title: "30-Day Quickstart Sprint",
              period: "Weeks 1–4",
              why: "High-density momentum built from your onboarding profile.",
              tasks: plan30Days.map((step, i) => ({
                title: step,
                description: `Milestone ${i + 1}`,
                minutes: 35,
                deliverable: "Completed step",
              })),
            },
          ],
          firstStep: plan30Days[0],
        },
      }),
      db.from("roadmaps").insert({
        user_id: userId,
        goal: body.dreamCareer,
        horizon: "90 days",
        roadmap: roadmap90Days,
      }),
      db.from("goals").insert({
        user_id: userId,
        title: `Land ${body.dreamCareer}`,
        category: "Get a job",
        progress: 15,
      }),
    ]);

    const coreFailure = coreWrites.find((r) => r.error);
    if (coreFailure?.error) throw coreFailure.error;

    await recordProductEvent(db, userId, "onboarding_completed", "/onboarding", "onboarding_launch");

    const status = getStorageStatus();
    return NextResponse.json({
      careerScore,
      recommendedJobs: scoredJobs,
      recommendedSkills: recommendedSkills.length ? recommendedSkills : ["Portfolio Case Study", "STAR Interviewing"],
      recommendedCourses,
      plan30Days,
      roadmap90Days,
      storageMode: status.mode,
      durable: status.durable,
    });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Please check your details." }, { status: 400 });
    }
    return apiDatabaseErrorResponse("/api/onboarding/launch", e, "Could not generate your Career OS plan.");
  }
}
