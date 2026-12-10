type ProfileLike = {
  display_name?: string;
  current_role?: string;
  experience?: string;
  dream_career?: string;
  education?: string;
  country?: string;
  skills?: string[];
  interests?: string[];
} | null;

type MemoryLike = {
  category?: string;
  title?: string;
  detail?: string;
  evidence?: string;
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

const KNOWN_SKILLS = [
  "typescript", "javascript", "react", "next.js", "node.js", "python", "sql", "postgresql",
  "aws", "docker", "kubernetes", "figma", "ux", "ui", "product management", "analytics",
  "tableau", "power bi", "machine learning", "ai", "llm", "system design", "graphql",
  "rest", "ci/cd", "git", "agile", "leadership", "stakeholder", "roadmap", "testing",
  "accessibility", "css", "tailwind", "java", "go", "rust", "c++", "excel", "experimentation",
];

function extractKeywordsFromText(text: string, limit = 10): string[] {
  const lower = text.toLowerCase();
  const found: string[] = [];
  for (const skill of KNOWN_SKILLS) {
    if (lower.includes(skill) && !found.includes(skill)) {
      found.push(skill);
    }
    if (found.length >= limit) break;
  }
  return found;
}

export function buildFallbackCoach(args: {
  mode: "analysis" | "matches" | "roadmap" | "interview" | "coach";
  profile: ProfileLike;
  input: string;
  goal?: string;
  horizon?: string;
  tone?: string;
  memories?: MemoryLike[];
}) {
  const { mode, profile, input, horizon = "90 days", memories = [] } = args;
  const target = profile?.dream_career || args.goal || "your target role";
  const current = profile?.current_role || "your current background";
  const skills = Array.isArray(profile?.skills) && profile.skills.length
    ? profile.skills
    : extractKeywordsFromText(input, 6);
  const effectiveSkills = skills.length ? skills : ["Problem solving", "Execution", "Communication"];

  if (mode === "analysis") {
    const hasMetrics = /\d+%|\$\d+|\d+\s*(users|customers|team|projects|months|years)/i.test(input);
    const readiness = Math.min(88, 52 + Math.min(20, effectiveSkills.length * 4) + (hasMetrics ? 12 : 0));
    const skillsScore = Math.min(90, 50 + effectiveSkills.length * 6);
    return {
      summary: `Based on ${current} and your direction toward ${target}, you already have foundational leverage in ${effectiveSkills.slice(0, 3).join(", ")}. The fastest way to convert interviews is pairing each core skill with measurable business outcomes.`,
      careerReadiness: readiness,
      skillsScore,
      strengths: [
        `Active grounding in ${effectiveSkills.slice(0, 3).join(", ")}`,
        profile?.experience ? `Prior experience: ${profile.experience}` : "Clear willingness to build structured career momentum",
        hasMetrics ? "You already include concrete numbers and scope in your background." : "Clear target direction makes role filtering straightforward.",
      ],
      gaps: [
        hasMetrics ? "Ensure your top 3 outcomes map 1-to-1 to job descriptions." : "Quantify impact (latency, revenue, hours saved, or adoption %) in your Career Memory.",
        `Align portfolio or project proof specifically to ${target} hiring rubrics.`,
      ],
      opportunities: [
        `Target roles where ${effectiveSkills[0]} overlaps with ${target} team needs.`,
        "Use warm referrals paired with a 3-bullet proof summary rather than cold applications alone.",
      ],
      risks: [
        "Applying broadly without checking requirement gaps reduces response rates.",
        "Generic resume bullets hide real ownership and decision-making.",
      ],
      actions: [
        { title: "Save 2 quantified accomplishments to Career Memory", reason: "Feeds interview answers and tailored cover letters automatically.", priority: "High" },
        { title: "Import 3 target roles by URL and run role fit", reason: "Surfaces exact requirement gaps before you apply.", priority: "High" },
        { title: "Run one timed interview round on your top role", reason: "Sharpens concise STAR delivery under pressure.", priority: "Medium" },
      ],
    };
  }

  if (mode === "matches") {
    const baseRole = profile?.dream_career || "Product & Engineering Specialist";
    const s = effectiveSkills;
    return {
      matches: [
        {
          title: baseRole,
          score: 88,
          salary: "Varies by region & level (benchmark local market bands)",
          difficulty: "Intermediate",
          skills: s.slice(0, 4),
          description: `Direct match with your stated direction and existing toolkit (${s.slice(0, 3).join(", ")}).`,
        },
        {
          title: `Senior / Lead ${baseRole}`,
          score: 79,
          salary: "Senior market band — verify scope & equity mix",
          difficulty: "Advanced",
          skills: [...s.slice(0, 3), "System ownership"],
          description: "High upside if you emphasize cross-functional ownership and measurable outcomes.",
        },
        {
          title: "Product Operations / Technical Program Lead",
          score: 76,
          salary: "Mid-to-senior band depending on company stage",
          difficulty: "Intermediate",
          skills: ["Execution", "Stakeholder alignment", ...s.slice(0, 2)],
          description: "Strong bridge role combining structured execution with domain fluency.",
        },
        {
          title: "Solutions Architect / Customer Engineer",
          score: 74,
          salary: "Base + variable bonus depending on geography",
          difficulty: "Intermediate",
          skills: ["Communication", ...s.slice(0, 3)],
          description: "Great fit if you enjoy translating technical systems into customer value.",
        },
        {
          title: "Founding Generalist (Seed / Series A)",
          score: 71,
          salary: "Lower cash + higher equity upside",
          difficulty: "Advanced",
          skills: ["Rapid shipping", ...s.slice(0, 2)],
          description: "High autonomy path where breadth and speed matter more than rigid credentials.",
        },
        {
          title: "Analytics & Growth Specialist",
          score: 68,
          salary: "Competitive across SaaS & tech-enabled teams",
          difficulty: "Foundational",
          skills: ["SQL", "Experimentation", ...s.slice(0, 2)],
          description: "Metrics-first role focused on funnel conversion and user retention.",
        },
      ],
    };
  }

  if (mode === "roadmap") {
    const gapMatch = input.match(/gap[s]?[^:]*:\s*([^.]+)/i)?.[1] || effectiveSkills[0] || "core role evidence";
    return {
      goal: `Position cleanly for ${target} within ${horizon}`,
      horizon,
      firstStep: `Pick one target posting for ${target} and benchmark your proof against ${gapMatch}.`,
      milestones: [
        {
          title: "Phase 1 · Evidence & Positioning",
          period: "Weeks 1–2",
          why: `Anchor your resume and Career Memory to what ${target} hiring managers screen for.`,
          tasks: [
            { title: "Capture 3 quantified proof stories", description: "Document situation, decision, and measurable outcome in Career Memory.", minutes: 25, deliverable: "3 Career Memory entries" },
            { title: `Address priority gap: ${gapMatch}`, description: "Complete a targeted hands-on mini-project or structured study block.", minutes: 45, deliverable: "Sharable proof artifact" },
          ],
        },
        {
          title: "Phase 2 · Targeted Pipeline & Referrals",
          period: "Weeks 3–6",
          why: "Warm outreach plus high-fit applications outperform high-volume cold applying.",
          tasks: [
            { title: "Import 5 high-fit roles & score each", description: "Only apply when your fit signal or gap plan is clear.", minutes: 30, deliverable: "5 scored applications" },
            { title: "Send 3 tailored referral messages", description: "Use Career CRM drafts anchored on your top memory proof.", minutes: 20, deliverable: "3 outreach messages" },
          ],
        },
        {
          title: "Phase 3 · Interview Conversion & Offer Calibration",
          period: `Weeks 7+ (${horizon})`,
          why: "Consistent STAR rehearsal and calm negotiation protect both conversion and compensation.",
          tasks: [
            { title: "Complete 3 timed voice interview drills", description: "Practice role-specific follow-up prompts and save outcomes.", minutes: 30, deliverable: "3 evaluated rounds" },
            { title: "Prepare negotiation anchors early", description: "Compare offers on total cash, equity, and scope before responding.", minutes: 20, deliverable: "Offer comparison playbook" },
          ],
        },
      ],
    };
  }

  if (mode === "interview") {
    const [qPart, aPart] = input.split(" ANSWER: ");
    const answerText = (aPart || input).trim();
    const words = answerText.split(/\s+/).filter(Boolean).length;
    const hasMetrics = /\d+%|\$\d+|\b\d+\b/.test(answerText);
    const hasActionVerb = /\b(built|led|designed|shipped|reduced|increased|created|launched|solved|resolved|owned)\b/i.test(answerText);
    const hasResult = /\b(result|outcome|impact|saved|improved|grew|delivered|launched)\b/i.test(answerText);

    const clarity = Math.min(92, 48 + Math.min(26, Math.round(words / 4)) + (hasActionVerb ? 12 : 0));
    const confidence = Math.min(90, 50 + (hasActionVerb ? 16 : 0) + (hasResult ? 14 : 0) + (words > 40 ? 8 : 0));
    const relevance = Math.min(92, 52 + (hasMetrics ? 18 : 0) + (hasResult ? 14 : 0));

    const topMemory = memories[0]?.title;
    return {
      confidence,
      clarity,
      relevance,
      feedback:
        words < 35
          ? "Your answer is concise, but interviewers need slightly more context on your specific decision and measurable outcome."
          : "Solid narrative arc. Tightening the opening context and leading with your quantified result will make this land even stronger.",
      whatWorked: [
        hasActionVerb ? "Strong ownership verbs showing what you personally drove." : "Clear willingness to address the core question directly.",
        words >= 35 ? "Good level of detail without rambling." : "Concise framing that leaves room for follow-up.",
      ],
      improve: [
        hasMetrics ? "State the headline metric in the final sentence so the takeaway sticks." : "Add at least one concrete metric (%, time saved, users impacted, or scale).",
        topMemory ? `Consider weaving in your saved proof: "${topMemory}".` : "Keep setup under 20% of the answer and spend 60% on actions and trade-offs.",
      ],
      strongerExample: `Context: While working on ${current}, we faced a clear bottleneck. Action: I personally led the fix by ${hasActionVerb ? "structuring the core trade-offs and shipping iteratively" : "aligning stakeholders and executing the highest-leverage solution"}. Result: We delivered measurable improvement${hasMetrics ? " aligned with the key target metric" : " (add your exact % or time saved here)"}.`,
      followUp: `What was the hardest trade-off you had to defend during that situation${qPart ? "" : ""}, and what would you do differently next time?`,
    };
  }

  // coach mode
  const topProof = memories[0]?.title;
  return {
    response: `Looking at your context${profile?.dream_career ? ` toward ${profile.dream_career}` : ""}: focus on the single highest-leverage bottleneck right now instead of trying to optimize everything at once.${topProof ? ` You already have strong proof ("${topProof}")—lead with that in outreach and interviews.` : ""}`,
    nextSteps: [
      `Pick one concrete target role or skill gap from "${input.slice(0, 60)}" and turn it into a 20-minute deliverable today.`,
      "Import a live job posting into Job Search to verify your exact requirement match.",
      "Log the outcome in Career Memory so every win compounds into future applications.",
    ],
    oneQuestion: "Which single role or skill gap would unlock the biggest confidence boost for you this week?",
  };
}

export function buildFallbackResumeReview(text: string, targetRole: string) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const bullets = text.split(/\n/).filter((l) => /^\s*[-•*]/.test(l));
  const metricMatches = text.match(/\d+%|\$\d+|\b\d+[kKmM]?\+?\b/g) || [];
  const keywords = extractKeywordsFromText(text, 10);

  const atsScore = Math.min(92, 48 + Math.min(24, keywords.length * 4) + (words > 180 ? 12 : 4));
  const readabilityScore = Math.min(92, 54 + (bullets.length >= 4 ? 20 : 8) + (words >= 150 && words <= 900 ? 12 : 4));
  const recruiterScore = Math.min(90, 46 + Math.min(24, metricMatches.length * 4) + (bullets.length >= 3 ? 12 : 4));

  const sampleLine =
    bullets[0]?.replace(/^\s*[-•*]\s*/, "").trim() ||
    text.split(/[.\n]/).map((s) => s.trim()).find((s) => s.length > 25) ||
    "Collaborated with team members to build and ship key features for customers.";

  return {
    atsScore,
    readabilityScore,
    recruiterScore,
    summary: `Reviewed ${words} words${targetRole ? ` for ${targetRole}` : ""}. Found ${keywords.length} recognized domain keywords and ${metricMatches.length} quantified signals. Tightening action-plus-impact bullets will give recruiters faster proof of ownership.`,
    strengths: [
      keywords.length ? `Clear keyword signals in ${keywords.slice(0, 5).join(", ")}` : "Readable baseline structure",
      metricMatches.length >= 2 ? `Good quantitative evidence (${metricMatches.slice(0, 4).join(", ")})` : "Solid base experience ready for metric framing",
      bullets.length >= 3 ? "Scannable bullet formatting for quick 6-second recruiter reviews" : "Concise overall length",
    ],
    gaps: [
      metricMatches.length < 3 ? "Add measurable outcomes (%, latency, revenue, or user scale) to more bullets." : "Ensure top 3 bullets match the target role's primary must-have requirements.",
      targetRole ? `Mirror exact terminology from 2–3 real "${targetRole}" postings in your summary and skills.` : "Specify a target role so keyword coverage can be tuned sharply.",
    ],
    improvements: [
      {
        before: sampleLine.slice(0, 180),
        after: `Led execution on ${sampleLine.slice(0, 80).replace(/\.$/, "")}, driving measurable improvements in delivery speed and user adoption ([add % or metric]).`,
        why: "Leads with clear personal ownership and pairs the task with business impact.",
      },
      {
        before: "Responsible for collaborating across teams to support ongoing projects and deliverables.",
        after: `Partnered across engineering, design, and stakeholders to ship [project name] ahead of schedule, cutting manual rework by [X]%.`,
        why: "Replaces passive 'responsible for' phrasing with concrete cross-functional delivery.",
      },
    ],
    keywords: keywords.length ? keywords : ["Ownership", "Cross-functional delivery", "Metrics", "System thinking"],
  };
}

export function buildFallbackFitReport(job: { company: string; role_title: string; job_description: string }, profile: ProfileLike) {
  const jdKeywords = extractKeywordsFromText(job.job_description, 8);
  const profileText = `${profile?.current_role || ""} ${profile?.experience || ""} ${profile?.dream_career || ""} ${(profile?.skills || []).join(" ")}`.toLowerCase();
  const profileTokens = new Set(tokenize(profileText));

  const reqSources = jdKeywords.length
    ? jdKeywords
    : job.job_description
        .split(/[\n•-]/)
        .map((s) => s.trim())
        .filter((s) => s.length > 15 && s.length < 90)
        .slice(0, 5);

  let matchedCount = 0;
  const requirements = reqSources.map((req, idx) => {
    const reqLower = req.toLowerCase();
    const matched = profileText.includes(reqLower) || tokenize(reqLower).some((t) => profileTokens.has(t) && t.length > 3);
    if (matched) matchedCount++;
    return {
      requirement: req,
      importance: idx < 3 ? "Must have" : "Useful",
      evidence: matched ? `Referenced in your profile (${profile?.current_role || "skills & experience"})` : null,
      gap: matched ? null : `Add concrete project or Career Memory proof demonstrating ${req}.`,
    };
  });

  const overallFit = reqSources.length ? Math.max(35, Math.min(92, Math.round((matchedCount / reqSources.length) * 100))) : 55;
  const gaps = requirements.filter((r) => r.gap).map((r) => r.requirement);

  return {
    overallFit,
    summary: `Compared ${job.role_title} at ${job.company} against your saved profile. Confirmed ${matchedCount} of ${requirements.length || 1} core signals; ${gaps.length ? `focus next on proving ${gaps.slice(0, 2).join(" and ")}.` : "strong alignment across key requirements."}`,
    requirements,
    nextActions: [
      gaps.length ? `Build or document 1 concrete proof example for ${gaps[0]} in Career Memory.` : "Generate your tailored Application Kit and warm outreach draft.",
      `Reach out to an alum or peer at ${job.company} via Career CRM before submitting.`,
    ],
    interviewThemes: requirements.slice(0, 3).map((r) => r.requirement),
  };
}

export function buildFallbackCopilot(
  job: { company: string; role_title: string; job_description: string },
  profile: ProfileLike,
  memories: MemoryLike[],
) {
  const name = profile?.display_name || "[Your Name]";
  const topMem = memories[0];
  const skills = Array.isArray(profile?.skills) && profile.skills.length ? profile.skills.slice(0, 4).join(", ") : "core domain skills";
  const reqs = extractKeywordsFromText(job.job_description, 4);

  return {
    positioning: `Position as a ${profile?.current_role || "high-ownership builder"} bringing ${skills}${topMem ? ` and proven delivery (${topMem.title})` : ""} directly to ${job.company}'s ${job.role_title} priorities.`,
    coverLetterDraft: `Dear ${job.company} Hiring Team,\n\nI’m excited to apply for the ${job.role_title} role at ${job.company}. In my work as ${profile?.current_role || "[ADD YOUR CURRENT ROLE]"}, I’ve focused on ${skills}${reqs.length ? `—directly aligned with your needs around ${reqs.slice(0, 2).join(" and ")}` : ""}.\n\n${topMem ? `For example: ${topMem.title} — ${topMem.detail}` : "[ADD YOUR DETAIL: 1–2 sentences on a measurable outcome you drove]"}\n\nI’d welcome the chance to discuss how I can contribute quickly to your team.\n\nBest regards,\n${name}`,
    outreachDraft: `Hi [Name],\n\nI noticed the ${job.role_title} opening at ${job.company} and your work on the team. Given my background in ${skills}${topMem ? ` (${topMem.title})` : ""}, I’d love to ask one quick question about what separates standout candidates for this team—and share a brief 3-bullet summary if helpful.\n\nBest,\n${name}`,
    interviewStories: [
      {
        theme: reqs[0] || "High-ownership execution",
        sourceEvidence: topMem ? `${topMem.title}${topMem.evidence ? ` (${topMem.evidence})` : ""}` : "Add a relevant achievement in Career Memory",
        question: `Tell me about a time you applied ${reqs[0] || "your core skills"} to solve an ambiguous problem.`,
        answerOutline: topMem
          ? `Situation: ${topMem.title}. Action: ${(topMem.detail || "").slice(0, 140)}. Result: ${topMem.evidence || "[ADD METRIC]"}.`
          : "Context -> Trade-off you made -> Action you owned -> Quantified result.",
      },
    ],
    verifyBeforeUse: [
      "Replace any bracketed placeholders ([Name], [ADD YOUR DETAIL]) with exact facts.",
      "Verify that every mentioned skill reflects hands-on experience you can defend in an interview.",
    ],
  };
}
