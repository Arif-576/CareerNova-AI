import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { careerSystem, generateCareerJson } from "@/lib/ai";
import { aiLanguageInstruction, languageBadgeNote, normalizeLanguage, type LanguageCode } from "@/lib/i18n";
import { buildMentorSynthesis, fetchFullCareerContext, type MentorContextSnapshot, type MentorSynthesis } from "@/lib/mentor-context";
import { recordProductEvent } from "@/lib/product-events";
import { logApiFailure } from "@/lib/server-error";
import { supabaseAdmin } from "@/lib/supabase-server";

const schema = z.object({
  mode: z.enum(["analysis", "matches", "roadmap", "interview", "coach"]),
  profile: z.record(z.string(), z.unknown()).optional(),
  goal: z.string().max(1000).optional(),
  input: z.string().min(1).max(12000),
  horizon: z.enum(["30 days", "90 days", "6 months", "1 year"]).optional(),
  tone: z.enum(["coach", "recruiter", "founder", "friend"]).optional(),
  questionType: z.enum(["behavioral", "hr", "technical", "mock", "leadership"]).optional(),
  lang: z.string().max(12).optional(),
});

const instructions: Record<string, string> = {
  analysis:
    "Step-by-step read all 7 signals (1. profile, 2. goals, 3. saved jobs, 4. roadmap, 5. skill gaps, 6. interview history, 7. career memory). Keep summary under 25 words. Return JSON with summary, careerReadiness (0-100), skillsScore (0-100), whySelected, expectedHiringImpact, timeRequired, nextAction, confidenceLevel, analysisSteps (string[7]), strengths[], gaps[], opportunities[], risks[], actions[{title,reason,priority}], recommendations[{category,title,why,hiringImpact,impact,timeRequired,nextAction,confidenceLevel}].",
  matches:
    "Step-by-step read all 7 signals first. Suggest 8 plausible roles anchored to user's skills, goals, saved pipeline gaps, and memory. Return JSON with whySelected, expectedHiringImpact, timeRequired, nextAction, confidenceLevel, analysisSteps (string[7]), matches[{title,score (0-100),salary (include geography caveat),difficulty (Foundational|Intermediate|Advanced),skills[],description}], recommendations[{category,title,why,hiringImpact,impact,timeRequired,nextAction,confidenceLevel}]. Never guarantee salaries or outcomes.",
  roadmap:
    "Step-by-step read all 7 signals first. Build a crisp 5-landmark quest roadmap (1. Beginner Camp, 2. Skill Forest, 3. Project Launch Pad, 4. Interview Arena, 5. Dream Job Kingdom). Keep every field concise and action-oriented. Return JSON with goal, horizon, whySelected, expectedHiringImpact, timeRequired, nextAction, confidenceLevel, analysisSteps (string[7]), milestones[{title,period,why,tasks[{title,description,minutes,deliverable}]}], firstStep, recommendations[{category,title,why,hiringImpact,impact,timeRequired,nextAction,confidenceLevel}].",
  interview:
    "Step-by-step read all 7 signals first. Act as a thoughtful interviewer. Keep feedback under 25 words. Return JSON with confidence, clarity, relevance (all 0-100), feedback, whatWorked[], improve[], strongerExample, followUp, whySelected, expectedHiringImpact, timeRequired, nextAction, confidenceLevel, analysisSteps (string[7]).",
  coach:
    "Step-by-step read all 7 signals first. Keep response to 2 short lines max, no essays. Name concrete courses, projects, roles, and timelines. Return JSON with response, whySelected, expectedHiringImpact, timeRequired, nextAction, confidenceLevel, analysisSteps (string[7]), nextSteps[], oneQuestion, recommendations[{category,title,why,hiringImpact,impact,timeRequired,nextAction,confidenceLevel}].",
};

function buildCoachFallback(opts: {
  mode: z.infer<typeof schema>["mode"];
  input: string;
  horizon?: string;
  tone?: string;
  ctx: MentorContextSnapshot;
  synthesis: MentorSynthesis;
}): Record<string, any> {
  const { ctx, synthesis } = opts;
  const skills = (ctx.profile?.skills || []).map(String).filter(Boolean);
  const target = synthesis.position.targetRole;
  const currentRole = synthesis.position.currentRole;
  const country = String(ctx.profile?.country || "").trim() || "your target market";
  const memTitles = ctx.memories.map((m) => m.title).filter(Boolean) as string[];
  const topSkills = skills.length ? skills.slice(0, 5) : ["Problem solving", "Execution", "Communication"];

  if (opts.mode === "analysis") {
    const readiness = synthesis.position.careerScore;
    const skillsScore = Math.min(92, Math.max(46, 48 + skills.length * 5 + (synthesis.skillGaps.length === 0 ? 10 : 0)));
    const primaryRec = synthesis.recommendations[0];
    return {
      summary: `Target: ${target}. Close ${synthesis.topSkill} via "${synthesis.topCourse.title}" and ship "${synthesis.topProject.title}" this week.`,
      careerReadiness: readiness,
      skillsScore,
      whySelected: primaryRec?.why,
      expectedHiringImpact: primaryRec?.hiringImpact,
      timeRequired: synthesis.timeRequired,
      nextAction: primaryRec?.nextAction,
      confidenceLevel: synthesis.confidenceLevel,
      analysisSteps: synthesis.analysisSteps,
      strengths: skills.length ? skills.slice(0, 4) : [target],
      gaps: synthesis.skillGaps,
      opportunities: [
        `Apply for ${synthesis.topJob.title} at ${synthesis.topJob.company} (${synthesis.topJob.matchScore}% match)`,
        `Complete ${synthesis.topCourse.title} (${synthesis.topCourse.duration})`,
      ],
      risks: [
        `Applying cold without closing ${synthesis.topSkill} lowers callback rates.`,
      ],
      actions: synthesis.recommendations.map((rec, i) => ({
        title: rec.title,
        reason: `${rec.hiringImpact} (${rec.timeRequired})`,
        priority: i < 2 ? "High" : "Medium",
      })),
      recommendations: synthesis.recommendations,
    };
  }

  if (opts.mode === "matches") {
    const primaryRec = synthesis.recommendations[3] || synthesis.recommendations[0];
    return {
      whySelected: primaryRec?.why,
      expectedHiringImpact: primaryRec?.hiringImpact,
      timeRequired: primaryRec?.timeRequired || "45 min this week",
      nextAction: primaryRec?.nextAction,
      confidenceLevel: primaryRec?.confidenceLevel || synthesis.confidenceLevel,
      analysisSteps: synthesis.analysisSteps,
      recommendations: synthesis.recommendations,
      matches: [
        {
          title: synthesis.topJob.title,
          score: synthesis.topJob.matchScore,
          salary: `${synthesis.topJob.location} · verify local bands`,
          difficulty: "Intermediate",
          skills: synthesis.topJob.tags.slice(0, 4),
          description: `${synthesis.topJob.company} · Resume ${synthesis.topJob.resumeMatch}%. Close ${synthesis.topJob.missingSkills[0] || synthesis.topSkill} to hit 90%+.`,
        },
        {
          title: `Senior ${target.replace(/^Senior\s+/i, "")}`,
          score: Math.max(70, synthesis.topJob.matchScore - 5),
          salary: `Market-dependent in ${country}`,
          difficulty: "Advanced",
          skills: [...topSkills.slice(0, 3), synthesis.topSkill],
          description: `Stretch track pairing ${topSkills.slice(0, 2).join(" + ")} with ${synthesis.topProject.title}.`,
        },
        {
          title: `${topSkills[0] || "Technical"} Solutions Specialist`,
          score: 79,
          salary: `Market-dependent in ${country}`,
          difficulty: "Intermediate",
          skills: [...topSkills.slice(0, 3), "Stakeholder Management"],
          description: "Bridge role pairing domain fluency with customer delivery.",
        },
        {
          title: "Product Operations & Growth Lead",
          score: 76,
          salary: `Remote · flexible bands`,
          difficulty: "Intermediate",
          skills: ["Analytics", "SQL", "Roadmapping", ...topSkills.slice(0, 1)],
          description: "Turns execution rigor into measurable activation speed.",
        },
      ],
    };
  }

  if (opts.mode === "roadmap") {
    const horizon = opts.horizon || "90 days";
    const roadRec = synthesis.recommendations[2] || synthesis.recommendations[0];
    return {
      goal: `${target} (${horizon}): close ${synthesis.topSkill} and unlock ${synthesis.topJob.title}.`,
      horizon,
      whySelected: roadRec?.why,
      expectedHiringImpact: roadRec?.hiringImpact,
      timeRequired: horizon === "30 days" ? "4 hrs/wk · 30 days" : "4 hrs/wk · 90 days",
      nextAction: roadRec?.nextAction || synthesis.recommendations[0]?.nextAction,
      confidenceLevel: synthesis.confidenceLevel,
      analysisSteps: synthesis.analysisSteps,
      recommendations: synthesis.recommendations,
      milestones: [
        {
          title: `🏠 Beginner Camp · Profile & Baseline`,
          period: "Level 1 · Week 1",
          why: "Locks in target role alignment and resume baseline.",
          tasks: [
            {
              title: `Set ${target} baseline`,
              description: `Align resume headlines for ${synthesis.topJob.title}.`,
              minutes: 25,
              deliverable: "Career Score baseline",
            },
          ],
        },
        {
          title: `⚔️ Skill Forest · Master ${synthesis.topSkill}`,
          period: "Level 2 · Weeks 2–3",
          why: synthesis.recommendations[0]?.hiringImpact || "Clears #1 ATS screen blocker.",
          tasks: [
            {
              title: `Watch ${synthesis.topCourse.title}`,
              description: `Close ${synthesis.topSkill} for ${synthesis.topJob.company}.`,
              minutes: 45,
              deliverable: "Course checkpoint",
            },
          ],
        },
        {
          title: `🚀 Project Launch Pad · Ship Proof`,
          period: "Level 3 · Weeks 4–6",
          why: "Live project proof doubles recruiter callbacks.",
          tasks: [
            {
              title: `Build ${synthesis.topProject.title}`,
              description: synthesis.topProject.deliverable,
              minutes: 90,
              deliverable: "Portfolio project",
            },
          ],
        },
        {
          title: `💼 Interview Arena · Timed Drills`,
          period: "Level 4 · Weeks 7–8",
          why: "85+ STAR confidence protects final-round pass rates.",
          tasks: [
            {
              title: "Complete 3 timed STAR drills",
              description: `Practice for ${synthesis.topJob.title} themes.`,
              minutes: 45,
              deliverable: "3 scored rounds",
            },
          ],
        },
        {
          title: `👑 Dream Job Kingdom · Apply & Win`,
          period: "Level 5 · Weeks 9+",
          why: "80%+ match + warm referral converts fast.",
          tasks: [
            {
              title: `Apply + 3 referrals for ${synthesis.topJob.title}`,
              description: `Link ${synthesis.topProject.title}.`,
              minutes: 30,
              deliverable: "Offers tracked",
            },
          ],
        },
      ],
      firstStep: synthesis.recommendations[0]?.nextAction || `Start ${synthesis.topCourse.title}.`,
    };
  }

  if (opts.mode === "interview") {
    const parts = opts.input.split(" ANSWER: ");
    const answerText = (parts[1] || opts.input).trim();
    const words = answerText.split(/\s+/).filter(Boolean).length;
    const hasNumbers = /\d+%|\$\d+|\d+x|\d+\s+(?:days|weeks|months|users|people|clients)/i.test(answerText);
    const hasActionVerb = /\b(built|led|designed|shipped|reduced|increased|launched|resolved|drove|created|managed)\b/i.test(answerText);
    const confidence = Math.min(92, 54 + (words > 45 ? 16 : 6) + (hasActionVerb ? 10 : 0) + (hasNumbers ? 10 : 0));
    const clarity = Math.min(90, 56 + (words >= 35 && words <= 220 ? 18 : 8) + (answerText.includes(".") ? 8 : 0));
    const relevance = Math.min(91, 58 + (hasActionVerb ? 14 : 6) + (memTitles.length ? 8 : 4));

    return {
      confidence,
      clarity,
      relevance,
      whySelected: `Scored against ${target} goals and ${ctx.savedJobs.length} saved jobs.`,
      expectedHiringImpact: `Quantifying STAR metrics lifts final-round pass odds for ${synthesis.topJob.title}.`,
      timeRequired: "15 min · 1 drill",
      nextAction: `Answer the follow-up in 60–90s citing 1 metric + ${synthesis.topSkill}.`,
      confidenceLevel: synthesis.confidenceLevel,
      analysisSteps: synthesis.analysisSteps,
      feedback:
        words < 35
          ? `Good start. Add one measurable metric and connect your action directly to ${synthesis.topSkill}.`
          : hasNumbers
            ? `Strong ownership and measurable proof for ${synthesis.topJob.title}.`
            : `Clear structure. Add one concrete metric (%, $, or time saved) to hit senior caliber.`,
      whatWorked: [
        hasActionVerb ? "Clear first-person ownership" : "Direct answer to the prompt",
        words >= 35 ? "Structured Situation-to-Action flow" : "Concise delivery",
      ],
      improve: [
        !hasNumbers ? "Add 1 measurable metric (%, latency, or users)" : "Highlight 1 key trade-off weighed",
        memTitles[0] ? `Cite Career Memory win: ${memTitles[0]}` : `Tie example to ${synthesis.topSkill}`,
      ],
      strongerExample: `Situation: Milestone stalled on ${synthesis.topSkill}. Action: I led ${synthesis.topProject.title} and aligned stakeholders. Result: Measurable reliability lift${memTitles[0] ? ` (${memTitles[0]})` : ""}.`,
      followUp: `What metric proved your ${synthesis.topSkill} solution worked for ${synthesis.topJob.title}?`,
    };
  }

  // coach mode
  const primaryRec = synthesis.recommendations[0];
  return {
    response: `${currentRole} → ${target} (Score ${synthesis.position.careerScore}/100). Start "${synthesis.topCourse.title}" and ship "${synthesis.topProject.title}" this week.`,
    whySelected: primaryRec?.why,
    expectedHiringImpact: primaryRec?.hiringImpact,
    timeRequired: primaryRec?.timeRequired || synthesis.timeRequired,
    nextAction: primaryRec?.nextAction,
    confidenceLevel: primaryRec?.confidenceLevel || synthesis.confidenceLevel,
    analysisSteps: synthesis.analysisSteps,
    recommendations: synthesis.recommendations,
    nextSteps: synthesis.recommendations.slice(0, 3).map((rec) => `${rec.nextAction} (${rec.timeRequired})`),
    oneQuestion: `Ready to start "${synthesis.topCourse.title}" or tailor your resume for ${synthesis.topJob.title}?`,
  };
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = schema.parse(await req.json());
    const db = supabaseAdmin();
    const ctx = await fetchFullCareerContext(db, userId);
    if (body.profile && ctx.profile) {
      ctx.profile = { ...ctx.profile, ...(body.profile as Record<string, any>) };
    } else if (body.profile && !ctx.profile) {
      ctx.profile = body.profile as Record<string, any>;
    }

    const synthesis = buildMentorSynthesis(ctx);

    const prompt = [
      `MODE: ${body.mode}`,
      `TONE: ${body.tone || "coach"}`,
      `1. READ PROFILE: ${JSON.stringify(ctx.profile || {})}`,
      `2. READ GOALS: ${JSON.stringify(ctx.goals)}`,
      `3. READ SAVED JOBS: ${JSON.stringify(ctx.savedJobs.map((a) => ({ company: a.company, role_title: a.role_title, status: a.status, fit_report: a.fit_report })))}`,
      `4. READ ROADMAP: ${JSON.stringify(ctx.roadmaps[0] || null)}`,
      `5. READ SKILL GAPS: ${JSON.stringify(synthesis.skillGaps)} | TOP SKILL: ${synthesis.topSkill} | MATCHED COURSE: ${synthesis.topCourse.title} (${synthesis.topCourse.source}) | RECOMMENDED PROJECT: ${synthesis.topProject.title}`,
      `6. READ INTERVIEW HISTORY (${ctx.interviews.length} rounds, avg ${synthesis.position.interviewAverage ?? "none"}): ${JSON.stringify(ctx.interviews.slice(0, 4))}`,
      `7. READ CAREER MEMORY: ${JSON.stringify(ctx.memories)}`,
      `TOP JOB OPPORTUNITY: ${synthesis.topJob.title} at ${synthesis.topJob.company} (${synthesis.topJob.matchScore}% match, missing: ${synthesis.topJob.missingSkills.join(", ")})`,
      `GOAL / HORIZON: ${body.goal || body.horizon || synthesis.position.targetRole}`,
      `USER INPUT: ${body.input}`,
      instructions[body.mode],
    ].join("\n\n");

    const lang: LanguageCode = normalizeLanguage(body.lang);
    const langInstruction = aiLanguageInstruction(lang);

    let parsed = await generateCareerJson<Record<string, any>>({
      systemPrompt: careerSystem + langInstruction,
      userPrompt: prompt,
      temperature: 0.4,
      thinkingLevel: "high",
    });

    if (!parsed) {
      parsed = buildCoachFallback({
        mode: body.mode,
        input: body.input,
        horizon: body.horizon,
        tone: body.tone,
        ctx,
        synthesis,
      });
      const prefix = languageBadgeNote(lang);
      if (prefix) {
        if (typeof parsed.summary === "string") parsed.summary = `${prefix}${parsed.summary}`;
        if (typeof parsed.response === "string") parsed.response = `${prefix}${parsed.response}`;
        if (typeof parsed.feedback === "string") parsed.feedback = `${prefix}${parsed.feedback}`;
        if (typeof parsed.goal === "string") parsed.goal = `${prefix}${parsed.goal}`;
      }
    } else {
      // Ensure 7-step reasoning and all 5 mandatory recommendation attributes are always present
      if (!Array.isArray(parsed.analysisSteps) || parsed.analysisSteps.length < 7) {
        parsed.analysisSteps = synthesis.analysisSteps;
      }
      if (!parsed.whySelected) parsed.whySelected = synthesis.recommendations[0]?.why;
      if (!parsed.expectedHiringImpact) parsed.expectedHiringImpact = synthesis.recommendations[0]?.hiringImpact;
      if (!parsed.timeRequired) parsed.timeRequired = synthesis.timeRequired;
      if (!parsed.nextAction) parsed.nextAction = synthesis.recommendations[0]?.nextAction;
      if (!parsed.confidenceLevel) parsed.confidenceLevel = synthesis.confidenceLevel;
      if (body.mode !== "interview") {
        if (!Array.isArray(parsed.recommendations) || parsed.recommendations.length === 0) {
          parsed.recommendations = synthesis.recommendations;
        } else {
          parsed.recommendations = parsed.recommendations.map((rec: any, idx: number) => {
            const fallbackRec = synthesis.recommendations[idx] || synthesis.recommendations[0];
            return {
              ...fallbackRec,
              ...rec,
              why: rec?.why || fallbackRec?.why,
              hiringImpact: rec?.hiringImpact || fallbackRec?.hiringImpact,
              timeRequired: rec?.timeRequired || fallbackRec?.timeRequired || synthesis.timeRequired,
              nextAction: rec?.nextAction || fallbackRec?.nextAction,
              confidenceLevel: rec?.confidenceLevel || fallbackRec?.confidenceLevel || synthesis.confidenceLevel,
            };
          });
        }
      }
    }

    if (body.mode === "analysis" || body.mode === "matches") {
      const { error } = await db.from("career_assessments").insert({ user_id: userId, kind: body.mode, result: parsed });
      if (error) throw error;
    }
    if (body.mode === "roadmap") {
      const { error } = await db
        .from("roadmaps")
        .insert({ user_id: userId, goal: body.input, horizon: body.horizon || "90 days", roadmap: parsed });
      if (error) throw error;
    }
    if (body.mode === "interview") {
      const { error } = await db.from("interview_sessions").insert({
        user_id: userId,
        role: body.goal || "Interview practice",
        question: body.input.split(" ANSWER: ")[0].replace("QUESTION: ", ""),
        answer: body.input.split(" ANSWER: ")[1] || body.input,
        evaluation: parsed,
      });
      if (error) throw error;
    }

    if (body.mode === "interview") await recordProductEvent(db, userId, "feature_used", "/interview", "interview_practice");
    if (body.mode === "analysis" || body.mode === "matches") {
      await recordProductEvent(db, userId, "feature_used", "/career", body.mode);
    }

    return NextResponse.json({ result: parsed });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: e.issues[0]?.message || "Check your request and try again." }, { status: 400 });
    }
    const requestId = logApiFailure("/api/coach", e);
    return NextResponse.json({ error: "Nova could not complete that request right now. Please try again.", requestId }, { status: 502 });
  }
}
