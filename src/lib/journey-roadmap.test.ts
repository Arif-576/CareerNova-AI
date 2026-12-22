import assert from "node:assert/strict";
import test from "node:test";
import {
  buildJourneyLevels,
  computeJourneyProgress,
  evaluateCompletionAward,
} from "./journey-roadmap";

test("buildJourneyLevels returns 5 connected levels with required details and frontend tasks", () => {
  const levels = buildJourneyLevels({
    targetRole: "Frontend React Developer",
    topSkill: "React",
  });

  assert.equal(levels.length, 5);
  assert.deepEqual(
    levels.map((l) => l.label),
    ["Foundations", "Skill Development", "Build Projects", "Interview Preparation", "Dream Career"],
  );

  // Level 2 matches the frontend learning checklist
  const lvl2 = levels[1];
  assert.ok(lvl2.tasks.some((t) => /HTML fundamentals/i.test(t.title)));
  assert.ok(lvl2.tasks.some((t) => /CSS fundamentals/i.test(t.title)));
  assert.ok(lvl2.tasks.some((t) => /JavaScript basics/i.test(t.title)));
  assert.ok(lvl2.tasks.some((t) => /responsive website/i.test(t.title)));

  for (const lvl of levels) {
    assert.ok(lvl.requiredSkills.length >= 3);
    assert.ok(lvl.resources.length >= 2);
    assert.ok(lvl.course.videoUrl.startsWith("https://"));
    assert.ok(lvl.practiceProject.title.length > 5);
    assert.ok(lvl.tasks.length >= 3);
    assert.ok(lvl.estimatedTime.length > 4);
    assert.ok(lvl.xpReward >= 60);
  }
});

test("computeJourneyProgress deduplicates task keys and updates level status accurately", () => {
  const levels = buildJourneyLevels({
    targetRole: "Frontend Developer",
    topSkill: "React",
  });

  const snap = computeJourneyProgress(levels, [
    { task_key: "lvl1-target-role", level: 1, xp_awarded: 20 },
    { task_key: "lvl1-target-role", level: 1, xp_awarded: 20 }, // duplicate must not double-count
    { task_key: "lvl1-list-skills", level: 1, xp_awarded: 20 },
    { task_key: "lvl1-first-goal", level: 1, xp_awarded: 20 },
  ]);

  assert.equal(snap.totalBonusXp, 60);
  assert.equal(snap.totalCompletedTasks, 3);
  assert.equal(snap.levels[0].status, "completed");
  assert.equal(snap.levels[0].progressPct, 100);
  assert.equal(snap.levels[1].status, "active");
  assert.equal(snap.levels[2].status, "locked");
  assert.equal(snap.levels[3].status, "locked");
  assert.equal(snap.levels[4].status, "locked");
  assert.deepEqual(snap.completedLevelNumbers, [1]);
});

test("evaluateCompletionAward prevents duplicate XP awards and rejects unknown tasks", () => {
  const levels = buildJourneyLevels({
    targetRole: "Data Analyst",
    topSkill: "SQL",
  });
  const existingKeys = new Set<string>(["lvl2-sql-joins"]);

  const first = evaluateCompletionAward({
    specs: levels,
    existingKeys,
    taskKey: "lvl2-sql-windows",
  });
  assert.equal(first.ok, true);
  assert.equal(first.alreadyCompleted, false);
  assert.equal(first.xpToAward, 25);
  assert.equal(first.level, 2);

  const dup = evaluateCompletionAward({
    specs: levels,
    existingKeys,
    taskKey: "lvl2-sql-joins",
  });
  assert.equal(dup.ok, true);
  assert.equal(dup.alreadyCompleted, true);
  assert.equal(dup.xpToAward, 0);

  const invalid = evaluateCompletionAward({
    specs: levels,
    existingKeys,
    taskKey: "nonexistent-hack-task",
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.xpToAward, 0);
});
