import type { SupabaseClient } from "@supabase/supabase-js";
import { CURATED_JOBS, scoreJobAgainstProfile, type JobMatchResult } from "@/lib/job-matcher";
import {
  buildJourneyLevels,
  computeJourneyProgress,
  type JourneyCompletionRecord,
  type JourneyProgressSnapshot,
} from "@/lib/journey-roadmap";
import { LEARNING_CATALOG, getCourseThumbnailKey, type CourseThumbnailKey, type LearningResource } from "@/lib/learning-catalog";

export type MentorProfileRecord = {
  display_name?: string | null;
  current_role?: string | null;
  experience?: string | null;
  dream_career?: string | null;
  country?: string | null;
  education?: string | null;
  skills?: string[] | null;
  interests?: string[] | null;
  weekly_hours?: number | null;
};

export type MentorGoalRecord = {
  id?: string;
  title?: string | null;
  category?: string | null;
  progress?: number | null;
  target_date?: string | null;
};

export type MentorJobRecord = {
  id?: string;
  company?: string | null;
  role_title?: string | null;
  status?: string | null;
  location?: string | null;
  follow_up_date?: string | null;
  fit_report?: {
    overallFit?: number;
    requirements?: { requirement?: string; importance?: string; gap?: string | null }[];
    nextActions?: string[];
  } | null;
};

export type MentorRoadmapRecord = {
  id?: string;
  goal?: string | null;
  horizon?: string | null;
  roadmap?: {
    goal?: string;
    firstStep?: string;
    milestones?: {
      title?: string;
      period?: string;
      why?: string;
      tasks?: { title?: string; description?: string; minutes?: number; deliverable?: string }[];
    }[];
  } | null;
};

export type MentorInterviewRecord = {
  id?: string;
  role?: string | null;
  question?: string | null;
  evaluation?: {
    confidence?: number;
    clarity?: number;
    relevance?: number;
    improve?: string[];
    feedback?: string;
  } | null;
  created_at?: string | null;
};

export type MentorMemoryRecord = {
  id?: string;
  category?: string | null;
  title?: string | null;
  detail?: string | null;
  evidence?: string | null;
};

export type MentorContextSnapshot = {
  profile: MentorProfileRecord | null;
  goals: MentorGoalRecord[];
  savedJobs: MentorJobRecord[];
  roadmaps: MentorRoadmapRecord[];
  interviews: MentorInterviewRecord[];
  memories: MentorMemoryRecord[];
  contactsCount: number;
  activeOffer: { company?: string | null; role_title?: string | null; deadline?: string | null } | null;
  latestResumeScore: number | null;
  completedRoadmapTasks?: JourneyCompletionRecord[];
};

export type StructuredRecommendation = {
  id: string;
  category: "skill" | "course" | "project" | "roadmap" | "job" | "interview";
  title: string;
  why: string;
  hiringImpact: string;
  impact: string;
  timeRequired: string;
  nextAction: string;
  confidenceLevel: string;
  href: string;
  ctaLabel: string;
  courseProvider?: string;
  courseDuration?: string;
  courseDifficulty?: string;
  learningOutcome?: string;
  videoTitle?: string;
  videoUrl?: string;
  recommendedProject?: string;
  thumbnailKey?: CourseThumbnailKey;
};

export type GamificationLevelNode = {
  level: number;
  emoji: string;
  landmark: string;
  title: string;
  subtitle: string;
  xpReward: number;
  rewardBadge: string;
  status: "completed" | "active" | "locked";
  href: string;
};

export type GamificationBadge = {
  id: string;
  title: string;
  earned: boolean;
  xp: number;
  hint: string;
};

export type WeeklyChallenge = {
  id: string;
  title: string;
  rewardXp: number;
  progress: number;
  target: number;
  href: string;
  ctaLabel: string;
};

export type DailyQuest = {
  id: string;
  emoji: string;
  title: string;
  skill: string;
  xpReward: number;
  rewardTitle: string;
  progress: number;
  target: number;
  completed: boolean;
  href: string;
  ctaLabel: string;
};

export type RewardItem = {
  id: string;
  emoji: string;
  title: string;
  xpRequired: number;
  unlocked: boolean;
  perk: string;
};

export type SkillBundle = {
  skill: string;
  bestVideo: {
    title: string;
    url: string;
    provider: string;
    duration: string;
    difficulty: string;
    thumbnailKey: CourseThumbnailKey;
    path: string;
  };
  bestCourse: {
    title: string;
    provider: string;
    url: string;
    duration: string;
    difficulty: string;
  };
  bestProject: string;
  estimatedTime: string;
  hiringImpact: string;
  href: string;
};

export type SkillTreeNode = {
  id: string;
  name: string;
  tier: "core" | "gap" | "mastery";
  status: "unlocked" | "next" | "locked";
  xpReward: number;
  courseTitle?: string;
  href: string;
  bundle?: SkillBundle;
};

export type ScoreBreakdownItem = {
  key: string;
  label: string;
  points: number;
  maxPoints: number;
  active: boolean;
  detail: string;
};

export type MentorSynthesis = {
  position: {
    careerScore: number;
    hasScoreData: boolean;
    scoreBreakdown: ScoreBreakdownItem[];
    stageLabel: string;
    currentRole: string;
    targetRole: string;
    bottleneck: string;
    activeRolesCount: number;
    goalsCount: number;
    memoriesCount: number;
    interviewAverage: number | null;
  };
  analysisSteps: string[];
  topSkill: string;
  topCourse: LearningResource;
  topProject: {
    title: string;
    deliverable: string;
    skillTarget: string;
    estimatedMinutes: number;
  };
  topRoadmapStep: {
    title: string;
    period: string;
    deliverable: string;
    horizon: string;
  };
  topJob: JobMatchResult;
  skillGaps: string[];
  confidenceLevel: string;
  timeRequired: string;
  signalsReviewed: number;
  recommendations: StructuredRecommendation[];
  skillBundles: SkillBundle[];
  gamification: {
    xp: number;
    level: number;
    levelTitle: string;
    nextLevelXp: number;
    levelProgressPct: number;
    streakDays: number;
    weeklyChallenge: WeeklyChallenge;
    quests: DailyQuest[];
    rewards: RewardItem[];
    badges: GamificationBadge[];
    levels: GamificationLevelNode[];
    journey?: JourneyProgressSnapshot;
  };
  skillTree: {
    targetRole: string;
    unlockedCount: number;
    totalCount: number;
    nodes: SkillTreeNode[];
  };
};

const ROLE_SKILL_DEFAULTS: { pattern: RegExp; skills: string[]; project: string }[] = [
  {
    pattern: /design|ux|ui|figma|product designer/i,
    skills: ["Design Systems", "UX Research", "Figma Prototyping"],
    project: "End-to-End Checkout & Onboarding Redesign Case Study in Figma",
  },
  {
    pattern: /data|analytics|analyst|sql|tableau|bi/i,
    skills: ["SQL", "A/B Testing", "Python Funnel Analytics"],
    project: "Product Activation & Cohort Retention SQL + Experiment Case Study",
  },
  {
    pattern: /product manager|pm|growth|operations/i,
    skills: ["Product Strategy", "A/B Testing", "SQL"],
    project: "Activation & Retention PRD with Funnel Metrics & Prioritization Spec",
  },
  {
    pattern: /ai|ml|machine learning|backend|platform|aws|docker/i,
    skills: ["System Design", "PostgreSQL", "AWS"],
    project: "Production LLM Workflow API with PostgreSQL Telemetry & Eval Harness",
  },
];

function inferTargetDefaults(targetRole: string, skills: string[]) {
  const hit = ROLE_SKILL_DEFAULTS.find((entry) => entry.pattern.test(targetRole));
  const fallbackSkills = hit?.skills || ["TypeScript", "System Design", "PostgreSQL"];
  const lowerOwned = new Set(skills.map((s) => s.toLowerCase()));
  const missing = fallbackSkills.filter((s) => !lowerOwned.has(s.toLowerCase()));
  return {
    skill: missing[0] || fallbackSkills[0],
    projectTitle: hit?.project || `Production ${targetRole || "Full-Stack"} Portfolio Case Study`,
  };
}

export function extractRecurringSkillGaps(ctx: MentorContextSnapshot): string[] {
  const owned = new Set((ctx.profile?.skills || []).map((s) => String(s).toLowerCase()));
  const gapCounts = new Map<string, number>();

  for (const job of ctx.savedJobs) {
    const reqs = Array.isArray(job.fit_report?.requirements) ? job.fit_report!.requirements : [];
    for (const r of reqs) {
      if (r?.gap && r?.requirement) {
        const label = String(r.requirement).trim();
        if (!owned.has(label.toLowerCase())) {
          gapCounts.set(label, (gapCounts.get(label) || 0) + 3);
        }
      }
    }
  }

  for (const interview of ctx.interviews) {
    const improves = Array.isArray(interview.evaluation?.improve) ? interview.evaluation!.improve : [];
    for (const item of improves.slice(0, 1)) {
      const clean = String(item || "").trim();
      if (clean.length >= 6 && clean.length <= 60) {
        gapCounts.set(clean, (gapCounts.get(clean) || 0) + 1);
      }
    }
  }

  const targetRole = String(ctx.profile?.dream_career || ctx.profile?.current_role || "Software Engineer").trim();
  const topCurated = [...CURATED_JOBS]
    .map((j) =>
      scoreJobAgainstProfile(j, {
        skills: ctx.profile?.skills || [],
        dreamCareer: targetRole,
        currentRole: ctx.profile?.current_role || "",
        memoryText: ctx.memories.map((m) => `${m.title || ""} ${m.detail || ""}`).join(" "),
      }),
    )
    .sort((a, b) => b.matchScore - a.matchScore);

  for (const job of topCurated.slice(0, 2)) {
    for (const missing of job.missingSkills) {
      gapCounts.set(missing, (gapCounts.get(missing) || 0) + 2);
    }
  }

  const ranked = [...gapCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  if (ranked.length > 0) return ranked.slice(0, 5);
  const inferred = inferTargetDefaults(targetRole, ctx.profile?.skills || []);
  return [inferred.skill, "STAR Outcome Quantification", "System Architecture Proof"];
}

export function matchLearningResource(topSkill: string, targetRole: string): LearningResource {
  const query = `${topSkill} ${targetRole}`.toLowerCase();
  const scored = LEARNING_CATALOG.map((item) => {
    const keywordHits = item.keywords.reduce((acc, kw) => (query.includes(kw.toLowerCase()) ? acc + 3 : acc), 0);
    const titleHit = item.title.toLowerCase().includes(topSkill.toLowerCase()) ? 4 : 0;
    const pathHit = query.includes(item.path.toLowerCase()) ? 2 : 0;
    return { item, score: keywordHits + titleHit + pathHit };
  }).sort((a, b) => b.score - a.score);

  return scored[0]?.item || LEARNING_CATALOG[0];
}

export function buildSkillBundle(
  skill: string,
  targetRole: string,
  options?: { topJobTitle?: string; impactedRolesCount?: number },
): SkillBundle {
  const course = matchLearningResource(skill, targetRole);
  const impacted = options?.impactedRolesCount ?? 4;
  const roleHint = options?.topJobTitle || targetRole || "target roles";
  return {
    skill,
    bestVideo: {
      title: course.videoTitle,
      url: course.videoUrl,
      provider: course.provider,
      duration: course.duration.split("·")[0]?.trim() || course.duration,
      difficulty: course.difficulty,
      thumbnailKey: getCourseThumbnailKey(course),
      path: course.path,
    },
    bestCourse: {
      title: course.title,
      provider: course.provider,
      url: course.url,
      duration: course.duration,
      difficulty: course.difficulty,
    },
    bestProject: course.recommendedProject,
    estimatedTime: course.duration,
    hiringImpact: `+${Math.min(28, 12 + impacted * 3)}% match across ${impacted} ${roleHint} openings`,
    href: `/learning?q=${encodeURIComponent(skill)}`,
  };
}

export function buildMentorSynthesis(ctx: MentorContextSnapshot): MentorSynthesis {
  const skills = (ctx.profile?.skills || []).map(String).filter(Boolean);
  const currentRole = String(ctx.profile?.current_role || "").trim() || "Emerging builder";
  const targetRole =
    String(ctx.profile?.dream_career || "").trim() ||
    String(ctx.goals[0]?.title || "").replace(/^Land\s+/i, "").trim() ||
    "Senior Full-Stack AI Engineer";
  const memoryText = ctx.memories.map((m) => `${m.title || ""} ${m.detail || ""} ${m.evidence || ""}`).join(" ");

  const scoredCatalogJobs = CURATED_JOBS.map((job) =>
    scoreJobAgainstProfile(job, {
      skills,
      dreamCareer: targetRole,
      currentRole,
      memoryText,
    }),
  ).sort((a, b) => b.matchScore - a.matchScore);

  const primarySaved = ctx.savedJobs[0];
  const topCatalogJob = scoredCatalogJobs[0];
  const topJob: JobMatchResult = primarySaved?.role_title
    ? {
        id: primarySaved.id || topCatalogJob.id,
        title: String(primarySaved.role_title),
        company: String(primarySaved.company || "Target Company"),
        location: String(primarySaved.location || "Remote"),
        remote: /remote/i.test(String(primarySaved.location || "Remote")),
        url: "/applications",
        tags: topCatalogJob.tags,
        description: `Saved pipeline opportunity (${primarySaved.status || "researching"})`,
        matchScore: primarySaved.fit_report?.overallFit ?? topCatalogJob.matchScore,
        resumeMatch: ctx.latestResumeScore ?? topCatalogJob.resumeMatch,
        skillGapMatch: topCatalogJob.skillGapMatch,
        matchedSkills: topCatalogJob.matchedSkills,
        missingSkills:
          (primarySaved.fit_report?.requirements || [])
            .filter((r) => r?.gap && r?.requirement)
            .map((r) => String(r.requirement))
            .slice(0, 3).length > 0
            ? (primarySaved.fit_report?.requirements || [])
                .filter((r) => r?.gap && r?.requirement)
                .map((r) => String(r.requirement))
                .slice(0, 3)
            : topCatalogJob.missingSkills,
      }
    : topCatalogJob;

  const skillGaps = extractRecurringSkillGaps(ctx);
  const topSkill = skillGaps[0] || inferTargetDefaults(targetRole, skills).skill;
  const topCourse = matchLearningResource(topSkill, targetRole);
  const inferred = inferTargetDefaults(targetRole, skills);

  const interviewScores = ctx.interviews
    .map((s) => {
      const ev = s.evaluation;
      if (!ev) return null;
      const vals = [ev.confidence, ev.clarity, ev.relevance].filter((v): v is number => typeof v === "number");
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
    })
    .filter((v): v is number => v !== null);

  const interviewAverage = interviewScores.length
    ? Math.round(interviewScores.reduce((a, b) => a + b, 0) / interviewScores.length)
    : null;

  const latestRoadmap = ctx.roadmaps[0];
  const firstMilestone = latestRoadmap?.roadmap?.milestones?.[0];
  const firstTask = firstMilestone?.tasks?.[0];
  const topRoadmapStep = {
    title: firstTask?.title || `Ship 1 proof artifact demonstrating ${topSkill} for ${topJob.title}`,
    period: firstMilestone?.period || "Days 1–14",
    deliverable: firstTask?.deliverable || `${topSkill} portfolio proof + tailored resume bullet`,
    horizon: latestRoadmap?.horizon || "90 days",
  };

  const avgGoalProgress = ctx.goals.length
    ? Math.round(ctx.goals.reduce((sum, g) => sum + (Number(g.progress) || 0), 0) / ctx.goals.length)
    : 0;

  const skillsPoints = Math.min(20, skills.length * 4);
  const resumePoints = ctx.latestResumeScore !== null ? Math.round(Math.min(100, Math.max(0, ctx.latestResumeScore)) * 0.2) : 0;
  const memoryPoints = Math.min(18, ctx.memories.length * 6);
  const jobsPoints = Math.min(16, ctx.savedJobs.length * 4);
  const interviewPoints = interviewAverage !== null ? Math.round(Math.min(100, Math.max(0, interviewAverage)) * 0.14) : 0;
  const goalPoints = ctx.goals.length > 0 ? Math.min(12, Math.max(2, Math.round(avgGoalProgress * 0.12))) : 0;

  const scoreBreakdown: ScoreBreakdownItem[] = [
    {
      key: "skills",
      label: "Skills",
      points: skillsPoints,
      maxPoints: 20,
      active: skills.length > 0,
      detail: skills.length ? `${skills.length} skill${skills.length === 1 ? "" : "s"} listed` : "Add skills in Profile",
    },
    {
      key: "resume",
      label: "Resume",
      points: resumePoints,
      maxPoints: 20,
      active: ctx.latestResumeScore !== null,
      detail: ctx.latestResumeScore !== null ? `Latest review ${ctx.latestResumeScore}/100` : "Analyze a resume",
    },
    {
      key: "memory",
      label: "Proof & Projects",
      points: memoryPoints,
      maxPoints: 18,
      active: ctx.memories.length > 0,
      detail: ctx.memories.length ? `${ctx.memories.length} win${ctx.memories.length === 1 ? "" : "s"} logged` : "Log a project win",
    },
    {
      key: "jobs",
      label: "Saved Jobs",
      points: jobsPoints,
      maxPoints: 16,
      active: ctx.savedJobs.length > 0,
      detail: ctx.savedJobs.length ? `${ctx.savedJobs.length} role${ctx.savedJobs.length === 1 ? "" : "s"} tracked` : "Save a target role",
    },
    {
      key: "interviews",
      label: "Interviews",
      points: interviewPoints,
      maxPoints: 14,
      active: interviewAverage !== null,
      detail: interviewAverage !== null ? `Avg ${interviewAverage}/100 across ${ctx.interviews.length}` : "Run a practice drill",
    },
    {
      key: "goals",
      label: "Goals",
      points: goalPoints,
      maxPoints: 12,
      active: ctx.goals.length > 0,
      detail: ctx.goals.length ? `${avgGoalProgress}% avg progress` : "Set a career goal",
    },
  ];

  const hasScoreData = scoreBreakdown.some((item) => item.active);
  const rawScoreTotal = scoreBreakdown.reduce((sum, item) => sum + item.points, 0);
  const careerScore = hasScoreData ? Math.min(100, rawScoreTotal) : 0;

  const stageLabel = !hasScoreData
    ? "Ready to Start"
    : careerScore >= 78
      ? "Interview-Ready Contender"
      : careerScore >= 46
        ? "High-Momentum Builder"
        : "Foundation & Proof Sprint";

  const bottleneck =
    ctx.memories.length < 2
      ? `Only ${ctx.memories.length} quantified Career Memory proof point${ctx.memories.length === 1 ? "" : "s"} saved`
      : ctx.savedJobs.length === 0
        ? `No live roles tracked yet for ${targetRole}`
        : interviewAverage !== null && interviewAverage < 75
          ? `Interview score averaging ${interviewAverage}/100 — needs quantified STAR depth`
          : `Missing verified project evidence for ${topSkill}`;

  const topProject = {
    title: inferred.projectTitle,
    deliverable: `Live repo + 3-bullet quantified case study proving ${topSkill}`,
    skillTarget: topSkill,
    estimatedMinutes: 90,
  };

  const savedMentioningTopSkill = ctx.savedJobs.filter((j) =>
    (j.fit_report?.requirements || []).some(
      (r) => r?.requirement && r.requirement.toLowerCase().includes(topSkill.toLowerCase()),
    ),
  ).length;
  const catalogMatchesMentioningTopSkill = scoredCatalogJobs.filter(
    (j) =>
      j.tags.some((t) => t.toLowerCase().includes(topSkill.toLowerCase())) ||
      j.missingSkills.some((m) => m.toLowerCase().includes(topSkill.toLowerCase())),
  ).length;
  const impactedRolesCount = Math.max(savedMentioningTopSkill, catalogMatchesMentioningTopSkill, 1);

  const signalPresenceCount = [
    Boolean(ctx.profile?.current_role || ctx.profile?.dream_career || skills.length > 0),
    ctx.goals.length > 0,
    ctx.savedJobs.length > 0,
    ctx.roadmaps.length > 0,
    skillGaps.length > 0,
    ctx.interviews.length > 0,
    ctx.memories.length > 0,
  ].filter(Boolean).length;

  const baseConfidencePct = Math.min(96, Math.max(66, 58 + signalPresenceCount * 5 + (ctx.savedJobs.length ? 3 : 0)));
  const confidenceTier = baseConfidencePct >= 82 ? "High" : baseConfidencePct >= 70 ? "Medium-High" : "Medium";
  const primaryConfidence = `${confidenceTier} (${baseConfidencePct}%)`;
  const primaryTimeRequired = "Week 1 · 4–6 hours (~45 min/day)";

  const savedJobSkillsMentioned = Array.from(
    new Set(
      ctx.savedJobs
        .flatMap((j) => (j.fit_report?.requirements || []).map((r) => r?.requirement || ""))
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ).slice(0, 3);

  const analysisSteps = [
    `1. Read profile: ${currentRole} targeting ${targetRole} with ${skills.length || 0} active skill${skills.length === 1 ? "" : "s"}${skills.length ? ` (${skills.slice(0, 4).join(", ")})` : ""}.`,
    `2. Read goals: ${ctx.goals.length ? `${ctx.goals.length} active goal${ctx.goals.length === 1 ? "" : "s"} (${avgGoalProgress}% average progress; lead goal: "${ctx.goals[0]?.title}")` : `No explicit goal saved yet; inferred priority target is ${targetRole}`}.`,
    `3. Read saved jobs: ${ctx.savedJobs.length ? `${ctx.savedJobs.length} pipeline role${ctx.savedJobs.length === 1 ? "" : "s"} led by ${topJob.title} at ${topJob.company} (${topJob.matchScore}% match)${savedJobSkillsMentioned.length ? ` mentioning ${savedJobSkillsMentioned.join(", ")}` : ""}` : `0 pipeline jobs saved yet; closest catalog role is ${topJob.title} at ${topJob.company} (${topJob.matchScore}% match)`}.`,
    `4. Read roadmap: ${latestRoadmap ? `Active ${topRoadmapStep.horizon} roadmap queued at "${topRoadmapStep.title}" (${topRoadmapStep.period})` : `No saved roadmap yet — queued Week 1 milestone: "${topRoadmapStep.title}"`}.`,
    `5. Read skill gaps: Top recurring missing requirement is ${topSkill}${skillGaps[1] ? ` followed by ${skillGaps[1]}` : ""}, affecting ${impactedRolesCount} target/saved role${impactedRolesCount === 1 ? "" : "s"}.`,
    `6. Read interview history: ${ctx.interviews.length ? `${ctx.interviews.length} scored practice round${ctx.interviews.length === 1 ? "" : "s"} (avg ${interviewAverage ?? "—"}/100)` : `0 timed STAR rounds logged yet — practice needed for ${topJob.title} screens`}.`,
    `7. Read career memory: ${ctx.memories.length ? `${ctx.memories.length} verified proof item${ctx.memories.length === 1 ? "" : "s"} (${ctx.memories.slice(0, 2).map((m) => m.title).filter(Boolean).join("; ")})` : `0 proof items logged yet — building "${topProject.title}" creates immediate recruiter evidence`}.`,
  ];

  const recommendations: StructuredRecommendation[] = [
    {
      id: "rec-skill",
      category: "skill",
      title: `Close ${topSkill} with ${topCourse.title} + ${topCourse.recommendedProject}`,
      why: `Your target role is ${targetRole}.${savedJobSkillsMentioned.length ? ` Your saved jobs already reference ${savedJobSkillsMentioned.join(" and ")}.` : ""} Closing ${topSkill} removes the #1 missing requirement between your current skills (${skills.slice(0, 3).join(", ") || currentRole}) and ${topJob.title} at ${topJob.company}.`,
      hiringImpact: `Increases role match scores across ${impactedRolesCount} saved/matched ${targetRole} opening${impactedRolesCount === 1 ? "" : "s"} and clears the main recruiter ATS screen blocker.`,
      impact: `Lifts overall readiness toward 85%+ and converts directly into 2 quantified resume bullets.`,
      timeRequired: `${topCourse.duration} · ${topCourse.difficulty}`,
      nextAction: `Watch "${topCourse.videoTitle}" (${topCourse.provider}, ${topCourse.duration}, ${topCourse.difficulty}) and build "${topCourse.recommendedProject}" during Week 1.`,
      confidenceLevel: primaryConfidence,
      href: `/learning?q=${encodeURIComponent(topSkill)}`,
      ctaLabel: `Open ${topCourse.title}`,
      courseProvider: topCourse.provider,
      courseDuration: topCourse.duration,
      courseDifficulty: topCourse.difficulty,
      learningOutcome: topCourse.learningOutcome,
      videoTitle: topCourse.videoTitle,
      videoUrl: topCourse.videoUrl,
      recommendedProject: topCourse.recommendedProject,
      thumbnailKey: getCourseThumbnailKey(topCourse),
    },
    {
      id: "rec-project",
      category: "project",
      title: `Ship portfolio project: ${topProject.title}`,
      why: `Your Career Memory has ${ctx.memories.length} proof win${ctx.memories.length === 1 ? "" : "s"}; shipped ${topSkill} projects convert recruiters 3x faster.`,
      hiringImpact: `Gives ${topJob.company} immediate proof of your ${topSkill} execution.`,
      impact: `Adds 1 verifiable link + 1 STAR interview story.`,
      timeRequired: "Weekend sprint · 90 minutes",
      nextAction: `Build "${topProject.deliverable}" and log it in Career Memory.`,
      confidenceLevel: `${baseConfidencePct >= 78 ? "High" : "Medium-High"} (${Math.max(72, baseConfidencePct - 2)}%)`,
      href: "/learning",
      ctaLabel: "Build project & log win",
    },
    {
      id: "rec-roadmap",
      category: "roadmap",
      title: `Execute Level step: ${topRoadmapStep.title}`,
      why: latestRoadmap
        ? `Prioritized for ${topRoadmapStep.period} right after your ${avgGoalProgress}% goals check.`
        : `Sequences ${topSkill} proof before cold applying.`,
      hiringImpact: `Doubles callback rate by pairing skill proof with tailored roles.`,
      impact: `Turns browsing into weekly interview momentum.`,
      timeRequired: "30 minutes today",
      nextAction: `Complete "${topRoadmapStep.deliverable}" to advance your next level.`,
      confidenceLevel: `${baseConfidencePct >= 75 ? "High" : "Medium-High"} (${Math.max(70, baseConfidencePct - 4)}%)`,
      href: "/career?tab=roadmap",
      ctaLabel: "Open level roadmap",
    },
    {
      id: "rec-job",
      category: "job",
      title: `Apply & tailor: ${topJob.title} at ${topJob.company} (${topJob.matchScore}%)`,
      why: `${topJob.matchedSkills.length ? `Matches ${topJob.matchedSkills.slice(0, 3).join(", ")}` : `Strong directional fit for ${targetRole}`}.`,
      hiringImpact: `${topJob.matchScore}%-fit roles yield 2–3x higher callback odds.`,
      impact: `Aligns resume keywords and live interview prep.`,
      timeRequired: "45 minutes this week",
      nextAction: ctx.savedJobs.length
        ? `Open ${topJob.title} fit report and send 1 warm referral note.`
        : `Save ${topJob.title}, run fit score, and submit a tailored CV.`,
      confidenceLevel: `${topJob.matchScore >= 75 ? "High" : "Medium-High"} (${Math.min(95, Math.max(70, topJob.matchScore))}%)`,
      href: ctx.savedJobs.length && primarySaved?.id ? `/applications?focus=${primarySaved.id}` : "/applications?discover=1",
      ctaLabel: ctx.savedJobs.length ? "Open role fit" : "View top job match",
    },
  ];

  // Gamification XP, Levels (1-5 Game Landmarks), Daily Streak, Weekly Challenge & Skill Tree
  const hasProfileCalibrated = Boolean(ctx.profile?.dream_career || skills.length > 0);
  const completedLearningCount = ctx.memories.filter((m) => String(m.title || "").startsWith("Completed ")).length;
  const lvl1Done = hasProfileCalibrated;
  const lvl2Done = ctx.memories.length >= 1 || completedLearningCount >= 1;
  const lvl3Done = ctx.latestResumeScore !== null && ctx.savedJobs.length >= 1;
  const lvl4Done = ctx.interviews.length >= 1;
  const lvl5Done = Boolean(ctx.activeOffer) || (lvl4Done && ctx.interviews.length >= 2 && ctx.savedJobs.length >= 2);
  const shortTarget = targetRole.split(/\s+/).slice(0, 2).join(" ") || "Dream Job";

  const baseLevelStatuses: Record<number, "completed" | "active" | "locked"> = {
    1: lvl1Done ? "completed" : "active",
    2: lvl2Done ? "completed" : lvl1Done ? "active" : "locked",
    3: lvl3Done ? "completed" : lvl2Done || ctx.savedJobs.length >= 1 ? "active" : "locked",
    4: lvl4Done ? "completed" : lvl3Done ? "active" : "locked",
    5: lvl5Done ? "completed" : lvl4Done ? "active" : "locked",
  };

  const journeySpecs = buildJourneyLevels({
    targetRole,
    topSkill,
    topCourse,
    topProjectTitle: topProject.title,
    topJobTitle: topJob.title,
    topJobCompany: topJob.company,
    baseStatuses: baseLevelStatuses,
  });

  const journey = computeJourneyProgress(
    journeySpecs,
    ctx.completedRoadmapTasks || [],
    baseLevelStatuses,
  );

  const baseXp =
    (hasProfileCalibrated ? 60 : 20) +
    Math.min(140, ctx.savedJobs.length * 35) +
    Math.min(300, ctx.memories.length * 60) +
    Math.min(240, ctx.interviews.length * 60) +
    (ctx.latestResumeScore !== null ? 60 : 0) +
    (ctx.roadmaps.length > 0 ? 50 : 0);

  const xp = Math.min(2000, baseXp + journey.totalBonusXp);

  const level = xp >= 650 ? 5 : xp >= 480 ? 4 : xp >= 300 ? 3 : xp >= 150 ? 2 : 1;
  const levelTitles = [
    "Camp Explorer",
    "Forest Challenger",
    "Launch Builder",
    "Arena Contender",
    "Kingdom Champion",
  ];
  const levelTitle = levelTitles[level - 1];
  const levelBounds = [0, 150, 300, 480, 650, 1200];
  const floorXp = levelBounds[level - 1];
  const nextLevelXp = levelBounds[level] || 1200;
  const levelProgressPct = Math.max(8, Math.min(100, Math.round(((xp - floorXp) / Math.max(1, nextLevelXp - floorXp)) * 100)));

  const lvl1Status = journey.levels[0]?.status || baseLevelStatuses[1];
  const lvl2Status = journey.levels[1]?.status || baseLevelStatuses[2];
  const lvl3Status = journey.levels[2]?.status || baseLevelStatuses[3];
  const lvl4Status = journey.levels[3]?.status || baseLevelStatuses[4];
  const lvl5Status = journey.levels[4]?.status || baseLevelStatuses[5];

  const levels: GamificationLevelNode[] = [
    {
      level: 1,
      emoji: "🏠",
      landmark: "Beginner Camp",
      title: "Direction & Score",
      subtitle: `${targetRole}`,
      xpReward: 60,
      rewardBadge: "Compass Token",
      status: lvl1Status,
      href: "/profile",
    },
    {
      level: 2,
      emoji: "⚔️",
      landmark: "Skill Forest",
      title: journey.levels[1]?.title || `Unlock ${topSkill}`,
      subtitle: journey.levels[1]?.course.title || topCourse.title,
      xpReward: 115,
      rewardBadge: "Skill Crest",
      status: lvl2Status,
      href: `/learning?q=${encodeURIComponent(topSkill)}`,
    },
    {
      level: 3,
      emoji: "🚀",
      landmark: "Project Launch Pad",
      title: "Proof & Resume Fit",
      subtitle: topProject.title,
      xpReward: 150,
      rewardBadge: "Launch Badge",
      status: lvl3Status,
      href: "/resume",
    },
    {
      level: 4,
      emoji: "💼",
      landmark: "Interview Arena",
      title: "Timed STAR Drills",
      subtitle: "80+ mock readiness",
      xpReward: 200,
      rewardBadge: "Arena Trophy",
      status: lvl4Status,
      href: "/interview",
    },
    {
      level: 5,
      emoji: "👑",
      landmark: "Dream Job Kingdom",
      title: `${shortTarget} Offers`,
      subtitle: topJob.title,
      xpReward: 300,
      rewardBadge: "Kingdom Crown",
      status: lvl5Status,
      href: "/outcomes",
    },
  ];

  const streakDays = Math.max(1, Math.min(30, 1 + ctx.memories.length + ctx.interviews.length + (ctx.savedJobs.length > 0 ? 1 : 0)));
  const challengeProgress = (completedLearningCount > 0 || ctx.memories.length > 0 ? 1 : 0) + (ctx.interviews.length > 0 ? 1 : 0);
  const weeklyChallenge: WeeklyChallenge = {
    id: "weekly-ship-drill",
    title: `Watch ${topSkill} video + 1 mock round`,
    rewardXp: 250,
    progress: challengeProgress,
    target: 2,
    href: challengeProgress === 0 ? `/learning?q=${encodeURIComponent(topSkill)}` : "/interview",
    ctaLabel: challengeProgress >= 2 ? "Claimed" : challengeProgress === 1 ? "Run mock round" : "Watch lesson",
  };

  const quests: DailyQuest[] = [
    {
      id: "quest-video",
      emoji: "🎬",
      title: `Watch ${topSkill} video (${topCourse.duration.split("·")[0]?.trim() || "4h"})`,
      skill: topSkill,
      xpReward: 100,
      rewardTitle: "Skill Crest",
      progress: completedLearningCount > 0 ? 1 : 0,
      target: 1,
      completed: completedLearningCount > 0,
      href: `/learning?q=${encodeURIComponent(topSkill)}`,
      ctaLabel: completedLearningCount > 0 ? "Completed" : "Watch now",
    },
    {
      id: "quest-project",
      emoji: "🚀",
      title: `Ship project proof: ${topCourse.recommendedProject}`,
      skill: topSkill,
      xpReward: 150,
      rewardTitle: "Launch Badge",
      progress: ctx.memories.length > 0 ? 1 : 0,
      target: 1,
      completed: ctx.memories.length > 0,
      href: "/career-os",
      ctaLabel: ctx.memories.length > 0 ? "Logged" : "Log proof",
    },
    {
      id: "quest-arena",
      emoji: "💼",
      title: `Run 1 voice drill for ${topJob.title}`,
      skill: topSkill,
      xpReward: 120,
      rewardTitle: "Arena Trophy",
      progress: ctx.interviews.length > 0 ? 1 : 0,
      target: 1,
      completed: ctx.interviews.length > 0,
      href: "/interview",
      ctaLabel: ctx.interviews.length > 0 ? "Completed" : "Start drill",
    },
  ];

  const rewards: RewardItem[] = [
    {
      id: "reward-compass",
      emoji: "🧭",
      title: "Compass Token",
      xpRequired: 60,
      unlocked: xp >= 60,
      perk: "Career score calibrated",
    },
    {
      id: "reward-crest",
      emoji: "🛡️",
      title: "Skill Crest",
      xpRequired: 150,
      unlocked: xp >= 150 || lvl2Done,
      perk: "+15% match boost unlocked",
    },
    {
      id: "reward-launch",
      emoji: "🚀",
      title: "Launch Badge",
      xpRequired: 300,
      unlocked: xp >= 300 || lvl3Done,
      perk: "Recruiter proof pack ready",
    },
    {
      id: "reward-crown",
      emoji: "👑",
      title: "Kingdom Crown",
      xpRequired: 650,
      unlocked: xp >= 650 || lvl5Done,
      perk: "Offer negotiation tier",
    },
  ];

  const badges: GamificationBadge[] = [
    {
      id: "badge-calibrated",
      title: "Compass Token",
      earned: lvl1Status === "completed",
      xp: 60,
      hint: "Level 1 Foundations cleared",
    },
    {
      id: "badge-learner",
      title: "Skill Crest",
      earned: lvl2Status === "completed",
      xp: 115,
      hint: "Level 2 Skill Development done",
    },
    {
      id: "badge-pipeline",
      title: "Launch Badge",
      earned: lvl3Status === "completed" || ctx.savedJobs.length >= 1,
      xp: 150,
      hint: "Level 3 Build Projects active",
    },
    {
      id: "badge-interview",
      title: "Arena Trophy",
      earned: lvl4Status === "completed",
      xp: 200,
      hint: "Level 4 Interview Prep cleared",
    },
  ];

  const skillBundles: SkillBundle[] = [topSkill, ...skillGaps.filter((g) => g !== topSkill)]
    .slice(0, 4)
    .map((skillName, idx) =>
      buildSkillBundle(skillName, targetRole, {
        topJobTitle: topJob.title,
        impactedRolesCount: idx === 0 ? impactedRolesCount : Math.max(2, impactedRolesCount - idx),
      }),
    );

  const coreNodes: SkillTreeNode[] = (skills.length ? skills : ["Problem Solving", "Execution"])
    .slice(0, 3)
    .map((skill, idx) => ({
      id: `core-${idx}`,
      name: skill,
      tier: "core",
      status: "unlocked",
      xpReward: 50,
      href: "/profile",
      bundle: buildSkillBundle(skill, targetRole, { topJobTitle: topJob.title, impactedRolesCount: 3 }),
    }));

  const gapNodes: SkillTreeNode[] = skillGaps.slice(0, 3).map((gapName, idx) => {
    const matched = matchLearningResource(gapName, targetRole);
    const bundle = buildSkillBundle(gapName, targetRole, {
      topJobTitle: topJob.title,
      impactedRolesCount: idx === 0 ? impactedRolesCount : Math.max(2, impactedRolesCount - idx),
    });
    return {
      id: `gap-${idx}`,
      name: gapName,
      tier: idx === 0 ? "gap" : "mastery",
      status: idx === 0 ? "next" : "locked",
      xpReward: idx === 0 ? 100 : 150,
      courseTitle: matched.title,
      href: `/learning?q=${encodeURIComponent(gapName)}`,
      bundle,
    };
  });

  const skillTreeNodes = [...coreNodes, ...gapNodes];

  return {
    position: {
      careerScore,
      stageLabel,
      currentRole,
      targetRole,
      bottleneck,
      hasScoreData,
      scoreBreakdown,
      activeRolesCount: ctx.savedJobs.length,
      goalsCount: ctx.goals.length,
      memoriesCount: ctx.memories.length,
      interviewAverage,
    },
    analysisSteps,
    topSkill,
    topCourse,
    topProject,
    topRoadmapStep,
    topJob,
    skillGaps,
    confidenceLevel: primaryConfidence,
    timeRequired: primaryTimeRequired,
    signalsReviewed: 7,
    recommendations,
    skillBundles,
    gamification: {
      xp,
      level,
      levelTitle,
      nextLevelXp,
      levelProgressPct,
      streakDays,
      weeklyChallenge,
      quests,
      rewards,
      badges,
      levels,
      journey,
    },
    skillTree: {
      targetRole,
      unlockedCount: coreNodes.length,
      totalCount: skillTreeNodes.length,
      nodes: skillTreeNodes,
    },
  };
}

export async function fetchFullCareerContext(db: SupabaseClient, userId: string): Promise<MentorContextSnapshot> {
  const [profileRes, goalsRes, appsRes, roadmapsRes, interviewsRes, memoriesRes, contactsRes, offersRes, resumeRes, roadmapTasksRes] =
    await Promise.all([
      db.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
      db.from("goals").select("id,title,category,progress,target_date").eq("user_id", userId).order("created_at", { ascending: false }).limit(8),
      db
        .from("job_applications")
        .select("id,company,role_title,status,location,follow_up_date,fit_report")
        .eq("user_id", userId)
        .not("status", "in", "(rejected,withdrawn)")
        .order("updated_at", { ascending: false })
        .limit(10),
      db.from("roadmaps").select("id,goal,horizon,roadmap").eq("user_id", userId).order("created_at", { ascending: false }).limit(3),
      db
        .from("interview_sessions")
        .select("id,role,question,evaluation,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(8),
      db
        .from("career_memories")
        .select("id,category,title,detail,evidence")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false })
        .limit(20),
      db.from("career_contacts").select("id", { count: "exact", head: true }).eq("user_id", userId),
      db
        .from("offers")
        .select("company,role_title,deadline")
        .eq("user_id", userId)
        .in("status", ["considering", "negotiating"])
        .limit(1),
      db
        .from("resume_reviews")
        .select("ats_score,readability_score,recruiter_score")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1),
      db
        .from("roadmap_task_completions")
        .select("task_key,level,xp_awarded,completed_at")
        .eq("user_id", userId)
        .order("completed_at", { ascending: false })
        .limit(100),
    ]);

  const latestResume = resumeRes.data?.[0];
  const latestResumeScore = latestResume
    ? Math.round((latestResume.ats_score + latestResume.readability_score + latestResume.recruiter_score) / 3)
    : null;

  return {
    profile: (profileRes.data as MentorProfileRecord | null) || null,
    goals: (goalsRes.data as MentorGoalRecord[]) || [],
    savedJobs: (appsRes.data as MentorJobRecord[]) || [],
    roadmaps: (roadmapsRes.data as MentorRoadmapRecord[]) || [],
    interviews: (interviewsRes.data as MentorInterviewRecord[]) || [],
    memories: (memoriesRes.data as MentorMemoryRecord[]) || [],
    contactsCount: contactsRes.count || 0,
    activeOffer: (offersRes.data?.[0] as MentorContextSnapshot["activeOffer"]) || null,
    latestResumeScore,
    completedRoadmapTasks: roadmapTasksRes.error ? [] : ((roadmapTasksRes.data as JourneyCompletionRecord[]) || []),
  };
}
