export type JobListing = {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  tags: string[];
  description: string;
  postedAt?: string;
};

export type JobMatchResult = JobListing & {
  matchScore: number;
  resumeMatch: number;
  skillGapMatch: number;
  matchedSkills: string[];
  missingSkills: string[];
};

export type MatchContext = {
  skills: string[];
  dreamCareer?: string;
  currentRole?: string;
  resumeText?: string;
  memoryText?: string;
};

export const CURATED_JOBS: JobListing[] = [
  {
    id: "rem-fullstack-ai",
    title: "Senior Full-Stack AI Engineer",
    company: "Vercel Labs Partner",
    location: "Remote · Global",
    remote: true,
    url: "https://remotive.com/remote-jobs/software-dev",
    tags: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "AI"],
    description: "Build fast AI-powered web workflows with React, Next.js, TypeScript, API integration, and SQL telemetry.",
  },
  {
    id: "rem-frontend-react",
    title: "Staff Frontend Product Engineer",
    company: "Linearity Cloud",
    location: "Remote · US / EU / APAC",
    remote: true,
    url: "https://remotive.com/remote-jobs/software-dev",
    tags: ["React", "TypeScript", "Design Systems", "Accessibility", "CSS"],
    description: "Own responsive frontend architecture, component systems, accessibility, and latency-focused UI engineering.",
  },
  {
    id: "rem-product-designer",
    title: "Senior Product Designer (AI Workflows)",
    company: "Figma Ecosystem",
    location: "Remote · Global",
    remote: true,
    url: "https://remotive.com/remote-jobs/design",
    tags: ["Figma", "UX Research", "Design Systems", "Prototyping", "Product Strategy"],
    description: "Design zero-friction SaaS workflows, conduct user interviews, and prototype conversational AI interfaces.",
  },
  {
    id: "rem-data-analytics",
    title: "Analytics & Decision Engineer",
    company: "MetricFlow",
    location: "Remote · Worldwide",
    remote: true,
    url: "https://remotive.com/remote-jobs/data",
    tags: ["SQL", "Python", "Data Analysis", "A/B Testing", "Tableau", "PostgreSQL"],
    description: "Turn product funnel telemetry into clear growth decisions using SQL, Python, experimentation, and BI dashboards.",
  },
  {
    id: "rem-product-manager",
    title: "Product Manager, Career & Learning",
    company: "EdVantage Global",
    location: "Remote · Flexible",
    remote: true,
    url: "https://remotive.com/remote-jobs/product",
    tags: ["Product Management", "Roadmapping", "User Interviews", "Analytics", "Growth"],
    description: "Lead activation, retention loops, roadmap prioritization, and AI-assisted onboarding outcomes.",
  },
  {
    id: "rem-ml-platform",
    title: "Applied AI & Backend Engineer",
    company: "ScaleOps",
    location: "Remote · Global",
    remote: true,
    url: "https://remotive.com/remote-jobs/software-dev",
    tags: ["Python", "Node.js", "Docker", "AWS", "REST APIs", "Machine Learning"],
    description: "Design resilient LLM evaluation pipelines, API backends, caching layers, and cloud deployments.",
  },
  {
    id: "hyb-solutions-eng",
    title: "Solutions Engineer",
    company: "CloudPulse",
    location: "Bangalore / Hybrid",
    remote: false,
    url: "https://remotive.com/remote-jobs/all-others",
    tags: ["REST APIs", "JavaScript", "Stakeholder Management", "SQL", "Communication"],
    description: "Partner with enterprise teams to prototype integrations, debug APIs, and lead technical discovery.",
  },
  {
    id: "rem-growth-ops",
    title: "Product Operations & Growth Lead",
    company: "LaunchPad Studio",
    location: "Remote · Global",
    remote: true,
    url: "https://remotive.com/remote-jobs/marketing",
    tags: ["Growth", "Analytics", "A/B Testing", "Product Strategy", "SQL"],
    description: "Optimize onboarding funnels, lifecycle messaging, experimentation velocity, and user activation.",
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
}

export function scoreJobAgainstProfile(job: JobListing, ctx: MatchContext): JobMatchResult {
  const userSkills = ctx.skills.map((s) => s.trim()).filter(Boolean);
  const userSkillsLower = userSkills.map((s) => s.toLowerCase());
  const resumeCorpus = `${ctx.resumeText || ""} ${ctx.memoryText || ""} ${ctx.currentRole || ""} ${userSkills.join(" ")}`.toLowerCase();
  const goalCorpus = `${ctx.dreamCareer || ""} ${ctx.currentRole || ""}`.toLowerCase();
  const jobCorpus = `${job.title} ${job.description} ${job.tags.join(" ")}`.toLowerCase();

  const reqTags = job.tags.length ? job.tags : tokenize(job.title).slice(0, 5);
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const tag of reqTags) {
    const tLow = tag.toLowerCase();
    const hasInSkills = userSkillsLower.some((s) => s.includes(tLow) || tLow.includes(s));
    const hasInResume = resumeCorpus.includes(tLow);
    if (hasInSkills || hasInResume) {
      matchedSkills.push(tag);
    } else {
      missingSkills.push(tag);
    }
  }

  const skillRatio = reqTags.length ? matchedSkills.length / reqTags.length : 0.5;

  const goalWords = tokenize(goalCorpus).filter((w) => !["senior", "lead", "junior", "manager"].includes(w));
  const titleHits = goalWords.filter((w) => jobCorpus.includes(w)).length;
  const titleAffinity = goalWords.length ? Math.min(1, titleHits / Math.max(1, Math.min(3, goalWords.length))) : 0.4;

  const resumeTokens = new Set(tokenize(resumeCorpus));
  const jobTokens = tokenize(`${job.title} ${job.description}`).filter((w) => w.length >= 4);
  const uniqueJobTokens = [...new Set(jobTokens)];
  const resumeOverlap = uniqueJobTokens.length
    ? uniqueJobTokens.filter((w) => resumeTokens.has(w)).length / uniqueJobTokens.length
    : 0.3;

  const skillGapMatch = Math.max(25, Math.min(98, Math.round(35 + skillRatio * 60)));
  const resumeMatch = Math.max(30, Math.min(97, Math.round(36 + resumeOverlap * 42 + skillRatio * 20)));
  const matchScore = Math.max(
    35,
    Math.min(98, Math.round(skillGapMatch * 0.45 + resumeMatch * 0.35 + titleAffinity * 20)),
  );

  return {
    ...job,
    matchScore,
    resumeMatch,
    skillGapMatch,
    matchedSkills,
    missingSkills: missingSkills.slice(0, 4),
  };
}
