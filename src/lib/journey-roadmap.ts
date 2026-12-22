import { LEARNING_CATALOG, getCourseThumbnailKey, type CourseThumbnailKey, type LearningResource } from "./learning-catalog";

export type JourneyTaskType = "learn" | "video" | "project" | "action";

export type JourneyTask = {
  key: string;
  title: string;
  description: string;
  xp: number;
  estimatedMinutes: number;
  type: JourneyTaskType;
  href: string;
  actionUrl?: string;
};

export type JourneyResource = {
  label: string;
  provider: string;
  url: string;
  type: "Course" | "Docs" | "Video" | "Guide";
};

export type JourneyLevelSpec = {
  level: 1 | 2 | 3 | 4 | 5;
  label: string;
  emoji: string;
  landmark: string;
  title: string;
  subtitle: string;
  estimatedTime: string;
  xpReward: number;
  rewardBadge: string;
  requiredSkills: string[];
  course: {
    id: string;
    title: string;
    provider: string;
    duration: string;
    difficulty: string;
    url: string;
    videoTitle: string;
    videoUrl: string;
    thumbnailKey: CourseThumbnailKey;
    path: string;
  };
  resources: JourneyResource[];
  practiceProject: {
    title: string;
    deliverable: string;
    href: string;
    externalUrl?: string;
  };
  tasks: JourneyTask[];
  href: string;
};

export type JourneyCompletionRecord = {
  task_key: string;
  level: number;
  xp_awarded: number;
  completed_at?: string | null;
};

export type JourneyLevelRuntime = JourneyLevelSpec & {
  status: "completed" | "active" | "locked";
  completedCount: number;
  totalCount: number;
  progressPct: number;
  earnedXp: number;
  completedTaskKeys: string[];
  nextTask: JourneyTask | null;
};

export type JourneyProgressSnapshot = {
  levels: JourneyLevelRuntime[];
  totalCompletedTasks: number;
  totalTasks: number;
  overallProgressPct: number;
  totalBonusXp: number;
  completedLevelNumbers: number[];
};

export type JourneyBuildInput = {
  targetRole: string;
  topSkill: string;
  topCourse?: LearningResource;
  topProjectTitle?: string;
  topJobTitle?: string;
  topJobCompany?: string;
  baseStatuses?: Record<number, "completed" | "active" | "locked">;
};

function findResourceById(id: string, fallback: LearningResource): LearningResource {
  return LEARNING_CATALOG.find((r) => r.id === id) || fallback;
}

function getLevel2Track(targetRole: string, topSkill: string, topCourse: LearningResource) {
  const role = `${targetRole} ${topSkill}`.toLowerCase();
  const isFrontend = /front|react|web|html|css|javascript|typescript|ui developer|next/i.test(role);
  const isData = /data|sql|analytics|analyst|pandas|bi|tableau|metric/i.test(role);
  const isDesign = /design|ux|ui\/ux|figma|product designer/i.test(role);
  const isProduct = /product manager|\bpm\b|growth|operations|roadmap/i.test(role);

  if (isFrontend) {
    const mdn = findResourceById("mdn-web", topCourse);
    return {
      title: "Frontend Skills",
      subtitle: "Master HTML, CSS, JavaScript & React foundations",
      estimatedTime: "6–8 hours · Week 1",
      requiredSkills: ["Semantic HTML", "Responsive CSS", "JavaScript ES6+", "React Basics"],
      course: mdn,
      resources: [
        { label: "MDN Learn Web Development", provider: "MDN Web Docs", url: "https://developer.mozilla.org/en-US/docs/Learn", type: "Docs" as const },
        { label: "freeCodeCamp Responsive Web Design", provider: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/", type: "Course" as const },
        { label: mdn.videoTitle, provider: mdn.provider, url: mdn.videoUrl, type: "Video" as const },
      ],
      practiceProject: {
        title: "Build a Responsive Portfolio Website",
        deliverable: "Deploy a mobile-first site with semantic HTML, CSS Grid/Flexbox, and interactive JS state.",
        href: "/learning?q=frontend",
        externalUrl: mdn.url,
      },
      tasks: [
        {
          key: "lvl2-html-fundamentals",
          title: "Complete HTML fundamentals",
          description: "Master semantic tags, accessible forms, landmarks, and document structure.",
          xp: 25,
          estimatedMinutes: 45,
          type: "learn" as const,
          href: "/learning?q=html",
          actionUrl: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content",
        },
        {
          key: "lvl2-css-fundamentals",
          title: "Complete CSS fundamentals",
          description: "Build flexible layouts with Flexbox, CSS Grid, spacing tokens, and media queries.",
          xp: 25,
          estimatedMinutes: 60,
          type: "learn" as const,
          href: "/learning?q=css",
          actionUrl: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics",
        },
        {
          key: "lvl2-javascript-basics",
          title: "Learn JavaScript basics",
          description: "Practice functions, arrays, async fetch calls, and DOM event handling.",
          xp: 25,
          estimatedMinutes: 75,
          type: "video" as const,
          href: "/learning?q=javascript",
          actionUrl: mdn.videoUrl,
        },
        {
          key: "lvl2-responsive-website",
          title: "Build a responsive website",
          description: "Combine HTML, CSS, and JS into a deployed responsive project for your portfolio.",
          xp: 40,
          estimatedMinutes: 90,
          type: "project" as const,
          href: "/career-os",
        },
      ],
    };
  }

  if (isData) {
    const sql = findResourceById("sqlbolt", topCourse);
    const kaggle = findResourceById("kaggle-learn", topCourse);
    return {
      title: "Core Data & SQL Skills",
      subtitle: "Query relational data, analyze funnels & visualize KPIs",
      estimatedTime: "6–8 hours · Week 1",
      requiredSkills: ["SQL Joins", "Window Functions", "Python & Pandas", "KPI Storytelling"],
      course: sql,
      resources: [
        { label: sql.title, provider: sql.provider, url: sql.url, type: "Course" as const },
        { label: kaggle.title, provider: kaggle.provider, url: kaggle.url, type: "Course" as const },
        { label: sql.videoTitle, provider: sql.provider, url: sql.videoUrl, type: "Video" as const },
      ],
      practiceProject: {
        title: "Cohort Retention & Funnel SQL Case Study",
        deliverable: "Write 8 analytical SQL queries and summarize actionable retention insights.",
        href: "/learning?q=SQL",
        externalUrl: sql.url,
      },
      tasks: [
        { key: "lvl2-sql-joins", title: "Master SQL SELECT, JOIN & GROUP BY", description: "Complete core relational querying drills with real datasets.", xp: 25, estimatedMinutes: 50, type: "learn" as const, href: "/learning?q=SQL", actionUrl: sql.url },
        { key: "lvl2-sql-windows", title: "Practice CTEs & window functions", description: "Solve ranking, rolling averages, and cohort retention queries.", xp: 25, estimatedMinutes: 60, type: "video" as const, href: "/learning?q=SQL", actionUrl: sql.videoUrl },
        { key: "lvl2-pandas-basics", title: "Clean a dataset with Python & Pandas", description: "Handle missing values, group metrics, and verify data quality.", xp: 25, estimatedMinutes: 70, type: "learn" as const, href: "/learning?q=python", actionUrl: kaggle.url },
        { key: "lvl2-kpi-dashboard", title: "Publish a 1-page KPI summary", description: "Turn SQL outputs into 3 executive recommendations for your portfolio.", xp: 40, estimatedMinutes: 90, type: "project" as const, href: "/career-os" },
      ],
    };
  }

  if (isDesign) {
    const figma = findResourceById("figma-resources", topCourse);
    const ux = findResourceById("google-ux", topCourse);
    return {
      title: "Product Design & UX Skills",
      subtitle: "Build wireframes, design tokens & usability case studies",
      estimatedTime: "6–8 hours · Week 1",
      requiredSkills: ["UX Research", "Wireframing", "Figma Auto Layout", "Design Tokens"],
      course: figma,
      resources: [
        { label: figma.title, provider: figma.provider, url: figma.url, type: "Course" as const },
        { label: ux.title, provider: ux.provider, url: ux.url, type: "Course" as const },
        { label: figma.videoTitle, provider: figma.provider, url: figma.videoUrl, type: "Video" as const },
      ],
      practiceProject: {
        title: "Redesign a 3-Screen Mobile Checkout Flow",
        deliverable: "Deliver an interactive Figma prototype with reusable components and UX rationale.",
        href: "/learning?q=figma",
        externalUrl: figma.url,
      },
      tasks: [
        { key: "lvl2-ux-principles", title: "Review core UX heuristics & flows", description: "Audit an existing signup or checkout journey for friction points.", xp: 25, estimatedMinutes: 45, type: "learn" as const, href: "/learning?q=ux", actionUrl: ux.url },
        { key: "lvl2-figma-autolayout", title: "Practice Figma Auto Layout & variants", description: "Watch the masterclass and build responsive button and card components.", xp: 25, estimatedMinutes: 60, type: "video" as const, href: "/learning?q=figma", actionUrl: figma.videoUrl },
        { key: "lvl2-design-tokens", title: "Define color, spacing & type tokens", description: "Structure reusable light and dark styles cleanly.", xp: 25, estimatedMinutes: 55, type: "learn" as const, href: "/learning?q=design%20systems", actionUrl: figma.url },
        { key: "lvl2-figma-prototype", title: "Build a clickable 3-screen prototype", description: "Link flows and capture notes from 2 quick usability checks.", xp: 40, estimatedMinutes: 90, type: "project" as const, href: "/career-os" },
      ],
    };
  }

  if (isProduct) {
    const pm = findResourceById("atlassian-pm", topCourse);
    return {
      title: "Product Strategy & Execution Skills",
      subtitle: "Frame problems, prioritize bets & write high-signal PRDs",
      estimatedTime: "5–7 hours · Week 1",
      requiredSkills: ["Discovery Research", "RICE Prioritization", "PRD Writing", "Success Metrics"],
      course: pm,
      resources: [
        { label: pm.title, provider: pm.provider, url: pm.url, type: "Course" as const },
        { label: pm.videoTitle, provider: pm.provider, url: pm.videoUrl, type: "Video" as const },
      ],
      practiceProject: {
        title: "Write a 1-Page Activation PRD",
        deliverable: "Include target user problem, north-star metric, RICE table, and rollout plan.",
        href: "/learning?q=product",
        externalUrl: pm.url,
      },
      tasks: [
        { key: "lvl2-pm-discovery", title: "Complete user discovery basics", description: "Draft 5 non-leading interview questions tied to a real funnel drop-off.", xp: 25, estimatedMinutes: 40, type: "learn" as const, href: "/learning?q=product", actionUrl: pm.url },
        { key: "lvl2-pm-metrics", title: "Learn activation & retention metrics", description: "Watch the fundamentals lesson and define north-star vs guardrail KPIs.", xp: 25, estimatedMinutes: 50, type: "video" as const, href: "/learning?q=metrics", actionUrl: pm.videoUrl },
        { key: "lvl2-pm-rice", title: "Prioritize 5 features using RICE", description: "Score reach, impact, confidence, and effort in a crisp matrix.", xp: 25, estimatedMinutes: 45, type: "learn" as const, href: "/goals" },
        { key: "lvl2-pm-prd", title: "Draft a 1-page PRD case study", description: "Publish your structured spec as reusable portfolio proof.", xp: 40, estimatedMinutes: 90, type: "project" as const, href: "/career-os" },
      ],
    };
  }

  return {
    title: `Unlock ${topSkill}`,
    subtitle: `Build job-ready mastery in ${topSkill} for ${targetRole}`,
    estimatedTime: "6–8 hours · Week 1",
    requiredSkills: [topSkill, "Core Fundamentals", "Problem Solving", "Applied Delivery"],
    course: topCourse,
    resources: [
      { label: topCourse.title, provider: topCourse.provider, url: topCourse.url, type: "Course" as const },
      { label: topCourse.videoTitle, provider: topCourse.provider, url: topCourse.videoUrl, type: "Video" as const },
      { label: "MDN / Core Reference Guide", provider: "Official Docs", url: topCourse.url, type: "Docs" as const },
    ],
    practiceProject: {
      title: topCourse.recommendedProject,
      deliverable: `Ship 1 working ${topSkill} artifact with a concise README and measured outcome.`,
      href: `/learning?q=${encodeURIComponent(topSkill)}`,
      externalUrl: topCourse.url,
    },
    tasks: [
      {
        key: "lvl2-skill-concepts",
        title: `Complete ${topSkill} fundamentals`,
        description: `Work through core concepts inside ${topCourse.title}.`,
        xp: 25,
        estimatedMinutes: 45,
        type: "learn" as const,
        href: `/learning?q=${encodeURIComponent(topSkill)}`,
        actionUrl: topCourse.url,
      },
      {
        key: "lvl2-skill-video",
        title: `Watch "${topCourse.videoTitle}"`,
        description: `Guided walkthrough from ${topCourse.provider} (${topCourse.difficulty}).`,
        xp: 25,
        estimatedMinutes: 60,
        type: "video" as const,
        href: `/learning?q=${encodeURIComponent(topSkill)}`,
        actionUrl: topCourse.videoUrl,
      },
      {
        key: "lvl2-skill-drill",
        title: `Practice 3 core ${topSkill} exercises`,
        description: "Turn passive watching into hands-on muscle memory.",
        xp: 25,
        estimatedMinutes: 55,
        type: "action" as const,
        href: `/learning?q=${encodeURIComponent(topSkill)}`,
        actionUrl: topCourse.url,
      },
      {
        key: "lvl2-skill-mini-project",
        title: "Build a mini practice project",
        description: topCourse.recommendedProject,
        xp: 40,
        estimatedMinutes: 90,
        type: "project" as const,
        href: "/career-os",
      },
    ],
  };
}

export function buildJourneyLevels(input: JourneyBuildInput): JourneyLevelSpec[] {
  const targetRole = input.targetRole.trim() || "Target Role";
  const topSkill = input.topSkill.trim() || "Core Skills";
  const defaultCourse = input.topCourse || LEARNING_CATALOG[0];
  const level2 = getLevel2Track(targetRole, topSkill, defaultCourse);
  const projectCourse = findResourceById("fullstack-ai-project", defaultCourse);
  const interviewCourse = findResourceById("designing-your-life", defaultCourse);
  const startupCourse = findResourceById("yc-talks", defaultCourse);

  return [
    {
      level: 1,
      label: "Foundations",
      emoji: "🏠",
      landmark: "Beginner Camp",
      title: "Foundations",
      subtitle: `Clarify direction & baseline score for ${targetRole}`,
      estimatedTime: "45 mins · Day 1",
      xpReward: 60,
      rewardBadge: "Compass Token",
      requiredSkills: ["Career Goal Clarity", "Skill Inventory", "Resume Baseline"],
      course: {
        id: interviewCourse.id,
        title: "Career Mapping Quickstart",
        provider: interviewCourse.provider,
        duration: "45 mins · Starter",
        difficulty: "Beginner",
        url: interviewCourse.url,
        videoTitle: interviewCourse.videoTitle,
        videoUrl: interviewCourse.videoUrl,
        thumbnailKey: getCourseThumbnailKey(interviewCourse),
        path: interviewCourse.path,
      },
      resources: [
        { label: "Profile & Target Role Setup", provider: "CareerNova", url: "/profile", type: "Guide" },
        { label: "Career Narrative Playbook", provider: interviewCourse.provider, url: interviewCourse.url, type: "Course" },
        { label: interviewCourse.videoTitle, provider: interviewCourse.provider, url: interviewCourse.videoUrl, type: "Video" },
      ],
      practiceProject: {
        title: "Complete Your Career Baseline Profile",
        deliverable: "Define your target role, list core skills, and set 1 active goal.",
        href: "/profile",
      },
      tasks: [
        { key: "lvl1-target-role", title: "Set your target dream role", description: "Anchor recommendations and skill gaps to one clear target title.", xp: 20, estimatedMinutes: 10, type: "action", href: "/profile" },
        { key: "lvl1-list-skills", title: "Add your top 5 current skills", description: "Unlock accurate Career Score and Skill Tree diagnostics.", xp: 20, estimatedMinutes: 10, type: "action", href: "/profile" },
        { key: "lvl1-first-goal", title: "Create a 90-day career goal", description: "Pick a concrete outcome and target milestone date.", xp: 20, estimatedMinutes: 15, type: "action", href: "/goals" },
      ],
      href: "/profile",
    },
    {
      level: 2,
      label: "Skill Development",
      emoji: "⚔️",
      landmark: "Skill Forest",
      title: level2.title,
      subtitle: level2.subtitle,
      estimatedTime: level2.estimatedTime,
      xpReward: 115,
      rewardBadge: "Skill Crest",
      requiredSkills: level2.requiredSkills,
      course: {
        id: level2.course.id,
        title: level2.course.title,
        provider: level2.course.provider,
        duration: level2.course.duration,
        difficulty: level2.course.difficulty,
        url: level2.course.url,
        videoTitle: level2.course.videoTitle,
        videoUrl: level2.course.videoUrl,
        thumbnailKey: getCourseThumbnailKey(level2.course),
        path: level2.course.path,
      },
      resources: level2.resources,
      practiceProject: level2.practiceProject,
      tasks: level2.tasks,
      href: `/learning?q=${encodeURIComponent(topSkill)}`,
    },
    {
      level: 3,
      label: "Build Projects",
      emoji: "🚀",
      landmark: "Project Launch Pad",
      title: "Build Projects & Proof",
      subtitle: input.topProjectTitle || projectCourse.recommendedProject,
      estimatedTime: "4–6 hours · Week 2",
      xpReward: 150,
      rewardBadge: "Launch Badge",
      requiredSkills: ["Project Scoping", "Portfolio Case Study", "Resume Alignment", "ATS Keywords"],
      course: {
        id: projectCourse.id,
        title: projectCourse.title,
        provider: projectCourse.provider,
        duration: projectCourse.duration,
        difficulty: projectCourse.difficulty,
        url: projectCourse.url,
        videoTitle: projectCourse.videoTitle,
        videoUrl: projectCourse.videoUrl,
        thumbnailKey: getCourseThumbnailKey(projectCourse),
        path: projectCourse.path,
      },
      resources: [
        { label: projectCourse.title, provider: projectCourse.provider, url: projectCourse.url, type: "Course" },
        { label: projectCourse.videoTitle, provider: projectCourse.provider, url: projectCourse.videoUrl, type: "Video" },
        { label: "Resume Fit Analyzer", provider: "CareerNova", url: "/resume", type: "Guide" },
      ],
      practiceProject: {
        title: input.topProjectTitle || projectCourse.recommendedProject,
        deliverable: "Live project link + 3 quantified resume bullets logged in Career Memory.",
        href: "/resume",
        externalUrl: projectCourse.url,
      },
      tasks: [
        { key: "lvl3-scope-project", title: "Scope your portfolio capstone project", description: "Define user problem, tech stack, and 1 measurable success metric.", xp: 30, estimatedMinutes: 30, type: "project", href: "/learning" },
        { key: "lvl3-ship-project", title: "Build & log your project proof", description: "Save the shipped outcome and link inside Career Memory.", xp: 50, estimatedMinutes: 120, type: "project", href: "/career-os" },
        { key: "lvl3-resume-review", title: "Run an ATS resume review", description: "Check keyword alignment and tighten your bullet points.", xp: 40, estimatedMinutes: 25, type: "action", href: "/resume" },
        { key: "lvl3-save-target-job", title: "Save 1 target job posting", description: "Anchor your resume and project story to a live opening.", xp: 30, estimatedMinutes: 15, type: "action", href: "/applications" },
      ],
      href: "/resume",
    },
    {
      level: 4,
      label: "Interview Preparation",
      emoji: "💼",
      landmark: "Interview Arena",
      title: "Interview Preparation",
      subtitle: "Sharpen quantified STAR answers & role-specific drills",
      estimatedTime: "3–4 hours · Week 3",
      xpReward: 200,
      rewardBadge: "Arena Trophy",
      requiredSkills: ["STAR Storytelling", "Technical Clarity", "Voice Confidence", "Question Prep"],
      course: {
        id: interviewCourse.id,
        title: interviewCourse.title,
        provider: interviewCourse.provider,
        duration: interviewCourse.duration,
        difficulty: interviewCourse.difficulty,
        url: interviewCourse.url,
        videoTitle: interviewCourse.videoTitle,
        videoUrl: interviewCourse.videoUrl,
        thumbnailKey: getCourseThumbnailKey(interviewCourse),
        path: interviewCourse.path,
      },
      resources: [
        { label: "Voice Mock Interview Studio", provider: "CareerNova", url: "/interview", type: "Guide" },
        { label: interviewCourse.title, provider: interviewCourse.provider, url: interviewCourse.url, type: "Course" },
        { label: interviewCourse.videoTitle, provider: interviewCourse.provider, url: interviewCourse.videoUrl, type: "Video" },
      ],
      practiceProject: {
        title: "Record 2 Quantified STAR Interview Rounds",
        deliverable: "Score 75+ on clarity, relevance, and confidence across core role prompts.",
        href: "/interview",
      },
      tasks: [
        { key: "lvl4-star-stories", title: "Prepare 3 quantified STAR stories", description: "Reuse wins from Career Memory with before/after metrics.", xp: 40, estimatedMinutes: 40, type: "learn", href: "/career-os" },
        { key: "lvl4-mock-round-1", title: "Complete your first mock interview", description: "Answer a role-specific prompt and review AI feedback.", xp: 60, estimatedMinutes: 25, type: "action", href: "/interview" },
        { key: "lvl4-fix-weak-spot", title: "Refine answers using coaching notes", description: "Tighten pacing, metrics, and technical trade-offs.", xp: 40, estimatedMinutes: 30, type: "learn", href: "/interview" },
        { key: "lvl4-mock-round-2", title: "Pass a timed voice practice round", description: "Aim for 80+ readiness before live recruiter loops.", xp: 60, estimatedMinutes: 25, type: "action", href: "/interview" },
      ],
      href: "/interview",
    },
    {
      level: 5,
      label: "Dream Career",
      emoji: "👑",
      landmark: "Dream Job Kingdom",
      title: `Land ${targetRole}`,
      subtitle: input.topJobTitle
        ? `Convert pipeline momentum toward ${input.topJobTitle}${input.topJobCompany ? ` at ${input.topJobCompany}` : ""}`
        : `Apply strategically, earn warm referrals & negotiate offers`,
      estimatedTime: "Ongoing · Week 4+",
      xpReward: 300,
      rewardBadge: "Kingdom Crown",
      requiredSkills: ["Warm Referrals", "Pipeline Execution", "Offer Comparison", "Negotiation"],
      course: {
        id: startupCourse.id,
        title: "Offer Strategy & Career Leverage",
        provider: startupCourse.provider,
        duration: startupCourse.duration,
        difficulty: startupCourse.difficulty,
        url: startupCourse.url,
        videoTitle: startupCourse.videoTitle,
        videoUrl: startupCourse.videoUrl,
        thumbnailKey: getCourseThumbnailKey(startupCourse),
        path: startupCourse.path,
      },
      resources: [
        { label: "Applications Pipeline", provider: "CareerNova", url: "/applications", type: "Guide" },
        { label: "Networking & Referrals", provider: "CareerNova", url: "/network", type: "Guide" },
        { label: "Offer & Negotiation Hub", provider: "CareerNova", url: "/outcomes", type: "Guide" },
      ],
      practiceProject: {
        title: "Execute a Warm Referral & Application Sprint",
        deliverable: "Apply to 3 high-fit roles and send 2 tailored referral check-ins.",
        href: "/applications",
      },
      tasks: [
        { key: "lvl5-apply-roles", title: "Submit tailored applications to 3 roles", description: "Focus on 75%+ match roles inside your Applications tracker.", xp: 75, estimatedMinutes: 60, type: "action", href: "/applications" },
        { key: "lvl5-warm-outreach", title: "Send 2 warm referral messages", description: "Reach out to hiring managers or alumni in your Network hub.", xp: 75, estimatedMinutes: 30, type: "action", href: "/network" },
        { key: "lvl5-follow-up", title: "Schedule follow-ups on active loops", description: "Keep recruiter conversations moving without dropping threads.", xp: 60, estimatedMinutes: 20, type: "action", href: "/applications" },
        { key: "lvl5-offer-review", title: "Compare offers & negotiation targets", description: "Evaluate base, equity, growth, and scope in Outcomes.", xp: 90, estimatedMinutes: 30, type: "action", href: "/outcomes" },
      ],
      href: "/outcomes",
    },
  ];
}

export function computeJourneyProgress(
  specs: JourneyLevelSpec[],
  completions: JourneyCompletionRecord[],
  baseStatuses: Record<number, "completed" | "active" | "locked"> = {},
): JourneyProgressSnapshot {
  // Deduplicate strictly by task_key so duplicate XP can never be counted twice.
  const uniqueMap = new Map<string, JourneyCompletionRecord>();
  for (const row of completions) {
    if (!row?.task_key || uniqueMap.has(row.task_key)) continue;
    uniqueMap.set(row.task_key, row);
  }

  let totalBonusXp = 0;
  for (const row of uniqueMap.values()) {
    totalBonusXp += Math.max(0, Number(row.xp_awarded) || 0);
  }

  const rawLevels = specs.map((spec) => {
    const completedTaskKeys = spec.tasks
      .filter((t) => uniqueMap.has(t.key))
      .map((t) => t.key);
    const earnedXp = spec.tasks.reduce(
      (sum, t) => sum + (uniqueMap.has(t.key) ? Number(uniqueMap.get(t.key)?.xp_awarded ?? t.xp) : 0),
      0,
    );
    const totalCount = spec.tasks.length;
    const completedCount = completedTaskKeys.length;
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const isCompleted = (totalCount > 0 && completedCount === totalCount) || baseStatuses[spec.level] === "completed";
    const nextTask = spec.tasks.find((t) => !uniqueMap.has(t.key)) || null;

    return {
      ...spec,
      completedCount,
      totalCount,
      progressPct: isCompleted ? 100 : progressPct,
      earnedXp,
      completedTaskKeys,
      nextTask,
      isCompleted,
    };
  });

  // First non-completed level becomes "active"; later levels are "locked" unless they already have progress or prior level is done.
  const firstIncompleteIdx = rawLevels.findIndex((l) => !l.isCompleted);
  const levels: JourneyLevelRuntime[] = rawLevels.map((lvl, idx) => {
    let status: "completed" | "active" | "locked" = "locked";
    if (lvl.isCompleted) {
      status = "completed";
    } else if (idx === firstIncompleteIdx || lvl.completedCount > 0 || baseStatuses[lvl.level] === "active") {
      status = "active";
    }
    const { isCompleted: _omit, ...rest } = lvl;
    return { ...rest, status };
  });

  const totalCompletedTasks = levels.reduce((sum, l) => sum + l.completedCount, 0);
  const totalTasks = levels.reduce((sum, l) => sum + l.totalCount, 0);
  const overallProgressPct = totalTasks > 0 ? Math.round((totalCompletedTasks / totalTasks) * 100) : 0;
  const completedLevelNumbers = levels.filter((l) => l.status === "completed").map((l) => l.level);

  return {
    levels,
    totalCompletedTasks,
    totalTasks,
    overallProgressPct,
    totalBonusXp,
    completedLevelNumbers,
  };
}

export function findJourneyTask(specs: JourneyLevelSpec[], taskKey: string): { level: JourneyLevelSpec; task: JourneyTask } | null {
  for (const level of specs) {
    const task = level.tasks.find((t) => t.key === taskKey);
    if (task) return { level, task };
  }
  return null;
}

export function evaluateCompletionAward(params: {
  specs: JourneyLevelSpec[];
  existingKeys: Set<string>;
  taskKey: string;
  levelNumber?: number;
}): { ok: boolean; alreadyCompleted: boolean; xpToAward: number; level: number; taskTitle: string; error?: string } {
  const hit = findJourneyTask(params.specs, params.taskKey);
  if (!hit) {
    // Allow custom generated roadmap checklist tasks with capped safe XP
    if (params.taskKey.startsWith("custom-roadmap:") && typeof params.levelNumber === "number" && params.levelNumber >= 1 && params.levelNumber <= 5) {
      const alreadyCompleted = params.existingKeys.has(params.taskKey);
      return {
        ok: true,
        alreadyCompleted,
        xpToAward: alreadyCompleted ? 0 : 25,
        level: params.levelNumber,
        taskTitle: "Roadmap quest",
      };
    }
    return {
      ok: false,
      alreadyCompleted: false,
      xpToAward: 0,
      level: params.levelNumber || 1,
      taskTitle: "",
      error: "Unknown roadmap task.",
    };
  }

  const alreadyCompleted = params.existingKeys.has(hit.task.key);
  return {
    ok: true,
    alreadyCompleted,
    xpToAward: alreadyCompleted ? 0 : hit.task.xp,
    level: hit.level.level,
    taskTitle: hit.task.title,
  };
}
