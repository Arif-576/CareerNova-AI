import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CURATED_JOBS, scoreJobAgainstProfile } from "./job-matcher";

describe("scoreJobAgainstProfile", () => {
  it("ranks matching React/TypeScript/AI roles higher than unrelated roles", () => {
    const ctx = {
      skills: ["TypeScript", "React", "Next.js", "Node.js", "AI", "PostgreSQL"],
      dreamCareer: "Senior Full-Stack AI Engineer",
      currentRole: "Full-Stack Developer",
      resumeText: "Built React and Next.js AI workflows backed by PostgreSQL and Node.js",
    };

    const scored = CURATED_JOBS.map((job) => scoreJobAgainstProfile(job, ctx)).sort(
      (a, b) => b.matchScore - a.matchScore,
    );

    assert.equal(scored[0].id, "rem-fullstack-ai");
    assert.ok(scored[0].matchScore >= 85);
    assert.ok(scored[0].resumeMatch >= 70);
    assert.ok(scored[0].skillGapMatch >= 85);
    assert.equal(scored[0].missingSkills.length, 0);
  });

  it("surfaces missing skills accurately when user lacks role requirements", () => {
    const target = CURATED_JOBS.find((j) => j.id === "rem-data-analytics")!;
    const result = scoreJobAgainstProfile(target, {
      skills: ["Figma", "CSS"],
      dreamCareer: "Product Designer",
    });

    assert.ok(result.missingSkills.length > 0);
    assert.ok(result.missingSkills.includes("SQL"));
    assert.ok(result.matchScore < 70);
  });
});
