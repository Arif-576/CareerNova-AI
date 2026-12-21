import assert from "node:assert/strict";
import test from "node:test";
import { buildMentorSynthesis, buildSkillBundle, type MentorContextSnapshot } from "./mentor-context";

test("buildMentorSynthesis provides concrete 4-part recommendations even for a brand-new sparse user", () => {
  const sparseCtx: MentorContextSnapshot = {
    profile: {
      display_name: "Asha",
      current_role: "CS Graduate",
      dream_career: "Analytics & Decision Engineer",
      skills: ["Python"],
    },
    goals: [],
    savedJobs: [],
    roadmaps: [],
    interviews: [],
    memories: [],
    contactsCount: 0,
    activeOffer: null,
    latestResumeScore: null,
  };

  const synthesis = buildMentorSynthesis(sparseCtx);

  assert.equal(synthesis.analysisSteps.length, 7);
  assert.equal(synthesis.signalsReviewed, 7);
  assert.ok(synthesis.analysisSteps[0].startsWith("1. Read profile:"));
  assert.ok(synthesis.analysisSteps[1].startsWith("2. Read goals:"));
  assert.ok(synthesis.analysisSteps[2].startsWith("3. Read saved jobs:"));
  assert.ok(synthesis.analysisSteps[3].startsWith("4. Read roadmap:"));
  assert.ok(synthesis.analysisSteps[4].startsWith("5. Read skill gaps:"));
  assert.ok(synthesis.analysisSteps[5].startsWith("6. Read interview history:"));
  assert.ok(synthesis.analysisSteps[6].startsWith("7. Read career memory:"));
  assert.ok(synthesis.topSkill.length > 1);
  assert.notEqual(synthesis.topSkill.toLowerCase(), "work on your skills");
  assert.ok(synthesis.topCourse.title.length > 3);
  assert.ok(synthesis.topJob.title.length > 3);
  assert.ok(synthesis.topJob.matchScore >= 35 && synthesis.topJob.matchScore <= 98);
  assert.ok(synthesis.confidenceLevel.includes("%"));
  assert.ok(synthesis.timeRequired.length > 5);
  assert.equal(synthesis.recommendations.length, 4);

  for (const rec of synthesis.recommendations) {
    assert.ok(rec.title.length > 5, `Expected specific title for ${rec.category}`);
    assert.ok(rec.why.length > 12, `Expected non-empty 'why' for ${rec.category}`);
    assert.ok(rec.hiringImpact.length > 12, `Expected non-empty 'hiringImpact' for ${rec.category}`);
    assert.ok(rec.impact.length > 12, `Expected non-empty 'impact' for ${rec.category}`);
    assert.ok(rec.timeRequired.length > 4, `Expected non-empty 'timeRequired' for ${rec.category}`);
    assert.ok(rec.nextAction.length > 12, `Expected non-empty 'nextAction' for ${rec.category}`);
    assert.ok(rec.confidenceLevel.includes("%"), `Expected calibrated 'confidenceLevel' for ${rec.category}`);
  }
});

test("buildMentorSynthesis prioritizes recurring job fit gaps, roadmap milestones, interview history, and career memory", () => {
  const richCtx: MentorContextSnapshot = {
    profile: {
      display_name: "Arif",
      current_role: "Frontend Engineer",
      dream_career: "Senior Full-Stack AI Engineer",
      skills: ["TypeScript", "React", "Next.js", "CSS"],
    },
    goals: [{ id: "g1", title: "Land Senior Full-Stack AI Engineer offer", category: "Get a job", progress: 45 }],
    savedJobs: [
      {
        id: "app-1",
        company: "Acme AI",
        role_title: "Full-Stack AI Engineer",
        status: "interview",
        location: "Remote",
        fit_report: {
          overallFit: 79,
          requirements: [
            { requirement: "TypeScript & React", importance: "Must have", gap: null },
            { requirement: "PostgreSQL", importance: "Must have", gap: "No production PostgreSQL project shown" },
          ],
        },
      },
    ],
    roadmaps: [
      {
        id: "rm-1",
        goal: "Senior Full-Stack AI Engineer",
        horizon: "90 days",
        roadmap: {
          milestones: [
            {
              period: "Weeks 1–2",
              title: "Database Proof Sprint",
              tasks: [{ title: "Ship PostgreSQL telemetry schema & query benchmark", deliverable: "GitHub case study" }],
            },
          ],
        },
      },
    ],
    interviews: [
      {
        id: "int-1",
        role: "Full-Stack AI Engineer",
        evaluation: { confidence: 76, clarity: 72, relevance: 80, improve: ["Quantify latency improvement"] },
      },
    ],
    memories: [
      { id: "m1", title: "Cut checkout TTFB by 38%", detail: "Refactored SSR data fetching", evidence: "38% faster load" },
      { id: "m2", title: "Built design system", detail: "Adopted across 6 product squads", evidence: "6 teams" },
    ],
    contactsCount: 3,
    activeOffer: null,
    latestResumeScore: 81,
  };

  const synthesis = buildMentorSynthesis(richCtx);

  assert.equal(synthesis.topSkill, "PostgreSQL");
  assert.equal(synthesis.topJob.company, "Acme AI");
  assert.equal(synthesis.topJob.matchScore, 79);
  assert.ok(synthesis.topRoadmapStep.title.includes("PostgreSQL"));
  assert.equal(synthesis.position.interviewAverage, 76);
  assert.equal(synthesis.analysisSteps.length, 7);
  assert.ok(synthesis.analysisSteps[2].includes("Acme AI"));
  assert.ok(synthesis.analysisSteps[5].includes("76/100"));
  assert.ok(synthesis.analysisSteps[6].includes("Cut checkout TTFB by 38%"));
  assert.ok(synthesis.confidenceLevel.startsWith("High"));
  assert.ok(synthesis.recommendations[0].why.includes("TypeScript & React"));
  assert.ok(synthesis.recommendations[0].nextAction.includes("Week 1"));
  assert.ok(synthesis.recommendations[0].courseProvider);
  assert.ok(synthesis.recommendations[0].courseDuration);
  assert.ok(synthesis.recommendations[0].courseDifficulty);
  assert.ok(synthesis.recommendations[0].learningOutcome);
  assert.ok(synthesis.recommendations[0].videoUrl?.startsWith("https://"));
  assert.ok(synthesis.recommendations[0].recommendedProject);
  assert.ok(synthesis.recommendations[0].thumbnailKey);
  assert.equal(synthesis.recommendations[2].href, "/career?tab=roadmap");
  assert.equal(synthesis.gamification.levels.length, 5);
  assert.deepEqual(
    synthesis.gamification.levels.map((l) => `${l.emoji} ${l.landmark}`),
    [
      "🏠 Beginner Camp",
      "⚔️ Skill Forest",
      "🚀 Project Launch Pad",
      "💼 Interview Arena",
      "👑 Dream Job Kingdom",
    ],
  );
  assert.ok(synthesis.gamification.xp >= 150);
  assert.ok(synthesis.gamification.streakDays >= 1);
  assert.ok(synthesis.gamification.weeklyChallenge.rewardXp >= 100);
  assert.ok(synthesis.gamification.quests.length >= 3);
  assert.ok(synthesis.gamification.rewards.length >= 4);
  assert.ok(synthesis.gamification.badges.length >= 4);
  assert.ok(synthesis.skillTree.nodes.length >= 4);
  assert.ok(synthesis.skillBundles.length >= 1);

  const bundle = buildSkillBundle("SQL", "Data Analyst");
  assert.ok(bundle.bestVideo.url.startsWith("https://"));
  assert.ok(bundle.bestVideo.provider.length > 1);
  assert.ok(bundle.bestCourse.title.length > 3);
  assert.ok(bundle.bestProject.length > 5);
  assert.ok(bundle.estimatedTime.length > 2);
  assert.ok(bundle.hiringImpact.includes("%"));
});

test("buildMentorSynthesis reports honest empty score state when workspace has no activity data", () => {
  const emptyCtx: MentorContextSnapshot = {
    profile: null,
    goals: [],
    savedJobs: [],
    roadmaps: [],
    interviews: [],
    memories: [],
    contactsCount: 0,
    activeOffer: null,
    latestResumeScore: null,
  };

  const synthesis = buildMentorSynthesis(emptyCtx);
  assert.equal(synthesis.position.hasScoreData, false);
  assert.equal(synthesis.position.careerScore, 0);
  assert.equal(synthesis.position.scoreBreakdown.length, 6);
  assert.equal(
    synthesis.position.scoreBreakdown.reduce((sum, item) => sum + item.points, 0),
    0,
  );
  assert.equal(
    synthesis.position.scoreBreakdown.reduce((sum, item) => sum + item.maxPoints, 0),
    100,
  );
});

test("buildMentorSynthesis scoreBreakdown sums exactly to careerScore for populated profiles", () => {
  const populatedCtx: MentorContextSnapshot = {
    profile: { display_name: "Arif", skills: ["React", "TypeScript", "SQL"] },
    goals: [{ id: "g1", title: "Target frontend role", progress: 50 }],
    savedJobs: [{ id: "j1", company: "Nova Corp", role_title: "Frontend Engineer" }],
    roadmaps: [],
    interviews: [{ id: "i1", evaluation: { confidence: 80, clarity: 80, relevance: 80 } }],
    memories: [{ id: "m1", title: "Built dashboard" }],
    contactsCount: 0,
    activeOffer: null,
    latestResumeScore: 75,
  };

  const synthesis = buildMentorSynthesis(populatedCtx);
  assert.equal(synthesis.position.hasScoreData, true);
  const sum = synthesis.position.scoreBreakdown.reduce((total, item) => total + item.points, 0);
  assert.equal(synthesis.position.careerScore, sum);
  assert.ok(synthesis.position.scoreBreakdown.every((item) => item.active));
});

