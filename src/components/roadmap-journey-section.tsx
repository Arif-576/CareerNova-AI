"use client";

import { useEffect, useState } from "react";
import { LevelProgressionMap } from "@/components/visual-progression";
import type { MentorSynthesis } from "@/lib/mentor-context";

export function RoadmapJourneySection() {
  const [gamification, setGamification] = useState<MentorSynthesis["gamification"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/dashboard")
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "Could not load your career journey.");
        return d;
      })
      .then((d) => {
        if (!cancelled && d?.mentorSynthesis?.gamification) {
          setGamification(d.mentorSynthesis.gamification);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load your career journey.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section className="island-roadmap-panel" aria-label="Loading career journey map">
        <div className="dashboard-skeleton" style={{ gridTemplateColumns: "1fr" }}>
          <i style={{ height: 140 }} />
        </div>
      </section>
    );
  }

  if (error || !gamification) {
    return null;
  }

  return (
    <LevelProgressionMap
      xp={gamification.xp}
      level={gamification.level}
      levelTitle={gamification.levelTitle}
      nextLevelXp={gamification.nextLevelXp}
      levelProgressPct={gamification.levelProgressPct}
      streakDays={gamification.streakDays}
      weeklyChallenge={gamification.weeklyChallenge}
      quests={gamification.quests}
      rewards={gamification.rewards}
      levels={gamification.levels}
      journey={gamification.journey}
      badges={gamification.badges}
      onGamificationUpdate={(next) => setGamification(next)}
    />
  );
}
