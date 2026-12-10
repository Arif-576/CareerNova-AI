"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  Flame,
  Gift,
  Lock,
  Play,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import type {
  GamificationBadge,
  GamificationLevelNode,
  SkillTreeNode,
  WeeklyChallenge,
} from "@/lib/mentor-context";

const STREAK_KEY = "careernova_daily_streak_v1";

export function LevelProgressionMap({
  xp,
  level,
  levelTitle,
  nextLevelXp,
  levelProgressPct,
  streakDays = 1,
  weeklyChallenge,
  levels,
  badges = [],
  compact = false,
}: {
  xp: number;
  level: number;
  levelTitle: string;
  nextLevelXp: number;
  levelProgressPct: number;
  streakDays?: number;
  weeklyChallenge?: WeeklyChallenge;
  levels: GamificationLevelNode[];
  badges?: GamificationBadge[];
  compact?: boolean;
}) {
  const [claimedIds, setClaimedIds] = useState<Record<number, boolean>>({});
  const [notice, setNotice] = useState("");
  const [clientStreak, setClientStreak] = useState(streakDays);

  useEffect(() => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem(STREAK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { lastDate?: string; count?: number };
        const prevCount = Math.max(streakDays, Number(parsed.count || 1));
        if (parsed.lastDate === today) {
          setClientStreak(prevCount);
        } else {
          const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
          const nextCount = parsed.lastDate === yesterday ? prevCount + 1 : Math.max(streakDays, 1);
          localStorage.setItem(STREAK_KEY, JSON.stringify({ lastDate: today, count: nextCount }));
          setClientStreak(nextCount);
        }
      } else {
        localStorage.setItem(STREAK_KEY, JSON.stringify({ lastDate: today, count: Math.max(streakDays, 1) }));
        setClientStreak(Math.max(streakDays, 1));
      }
    } catch {
      setClientStreak(streakDays);
    }
  }, [streakDays]);

  const bonusXp = Object.values(claimedIds).filter(Boolean).length * 25;
  const displayXp = xp + bonusXp;

  function toggleLevelNode(node: GamificationLevelNode) {
    const nextClaimed = !claimedIds[node.level];
    setClaimedIds((prev) => ({ ...prev, [node.level]: nextClaimed }));
    if (nextClaimed) {
      setNotice(`${node.emoji} ${node.landmark} cleared! Claimed +${node.xpReward} XP (${node.rewardBadge})`);
      setTimeout(() => setNotice(""), 2800);
    }
  }

  return (
    <section className="panel progression-panel" aria-label="Career journey map and XP progression">
      <div className="xp-banner">
        <div className="xp-rank-block">
          <div className="xp-level-orb" aria-hidden="true">
            <Trophy size={18} />
          </div>
          <div>
            <div className="xp-eyebrow">
              LEVEL {level} · {levelTitle.toUpperCase()}
            </div>
            <div className="xp-bar-wrap">
              <div
                className="xp-bar-track"
                role="progressbar"
                aria-valuenow={levelProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i className="xp-bar-fill" style={{ width: `${Math.max(8, levelProgressPct)}%` }} />
              </div>
              <span className="xp-tabular">
                {displayXp} / {nextLevelXp} XP
              </span>
            </div>
          </div>
        </div>

        <div className="gamify-pills-row">
          <div className="streak-chip" title="Daily CareerNova streak">
            <Flame size={14} />
            <span className="xp-tabular">{clientStreak}-day streak</span>
          </div>

          {!compact &&
            badges.slice(0, 3).map((b) => (
              <div key={b.id} className={`badge-item ${b.earned ? "earned" : "locked"}`} title={b.hint}>
                <Award size={14} />
                <span>{b.title}</span>
              </div>
            ))}
        </div>
      </div>

      {!compact && weeklyChallenge && (
        <div className="weekly-challenge-bar">
          <div className="weekly-challenge-copy">
            <span className="weekly-challenge-icon" aria-hidden="true">
              <Gift size={15} />
            </span>
            <div>
              <strong>Weekly Challenge: {weeklyChallenge.title}</strong>
              <small className="xp-tabular">
                {weeklyChallenge.progress} / {weeklyChallenge.target} done · +{weeklyChallenge.rewardXp} Bonus XP
              </small>
            </div>
          </div>
          <Link href={weeklyChallenge.href} className="show-more-btn" style={{ minHeight: 32 }}>
            {weeklyChallenge.ctaLabel} <ArrowRight size={13} />
          </Link>
        </div>
      )}

      {notice && (
        <div className="celebration-toast" role="status" style={{ marginTop: 10 }}>
          <Sparkles size={14} /> {notice}
        </div>
      )}

      {/* Game-Style Journey Map: Village -> Skill Forest -> Proof Mountain -> Interview City -> Role Kingdom */}
      <div className="journey-map-track" role="list" aria-label="Visual career journey roadmap">
        {levels.map((node, idx) => {
          const isCompleted = node.status === "completed" || Boolean(claimedIds[node.level]);
          const isActive = !isCompleted && node.status === "active";
          const stateClass = isCompleted ? "completed" : isActive ? "active" : "locked";
          const stateLabel = isCompleted ? "Cleared" : isActive ? "Current Quest" : "Locked";

          return (
            <div className="journey-segment" key={node.level} role="listitem">
              <div className={`journey-landmark ${stateClass}`}>
                <div className="journey-landmark-top">
                  <button
                    type="button"
                    className={`journey-emoji-orb ${stateClass}`}
                    onClick={() => toggleLevelNode(node)}
                    aria-label={`Toggle ${node.landmark}: ${node.title}`}
                    aria-pressed={isCompleted}
                  >
                    <span aria-hidden="true">{node.emoji}</span>
                    <span className="journey-state-badge">
                      {isCompleted ? <Check size={10} /> : isActive ? <Play size={9} fill="currentColor" /> : <Lock size={9} />}
                    </span>
                  </button>
                  <div className="level-node-meta">
                    <span>LVL {node.level}</span>
                    <span>·</span>
                    <span style={{ color: isCompleted ? "var(--emerald)" : "var(--blue)" }}>+{node.xpReward} XP</span>
                  </div>
                </div>

                <div className="journey-landmark-name">{node.landmark}</div>
                <h3>{node.title}</h3>
                <p>{node.subtitle}</p>

                <div className="journey-reward-row">
                  <Trophy size={11} />
                  <span>{node.rewardBadge}</span>
                </div>

                <div className="level-node-foot">
                  <span className={`level-status-text ${stateClass}`}>{stateLabel}</span>
                  <Link href={node.href} className="quiet-link" style={{ fontSize: 12 }}>
                    {isCompleted ? "Replay" : "Start"} <ArrowRight size={12} />
                  </Link>
                </div>
              </div>

              {idx < levels.length - 1 && (
                <div className={`journey-connector ${isCompleted ? "completed" : ""}`} aria-hidden="true">
                  <span className="journey-path-line" />
                  <ArrowRight size={14} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function VisualSkillTree({
  targetRole,
  unlockedCount,
  totalCount,
  nodes,
}: {
  targetRole: string;
  unlockedCount: number;
  totalCount: number;
  nodes: SkillTreeNode[];
}) {
  const coreNodes = nodes.filter((n) => n.tier === "core");
  const unlockNodes = nodes.filter((n) => n.tier !== "core");

  return (
    <section className="panel skill-tree-panel" aria-label="Visual career skill tree">
      <div className="panel-heading">
        <div>
          <h2>Visual Skill Tree</h2>
          <p>
            {unlockedCount} of {totalCount} skills unlocked for {targetRole}
          </p>
        </div>
        <Link className="quiet-link" href="/learning">
          Unlock next <ArrowRight size={13} />
        </Link>
      </div>

      <div className="skill-tree-canvas">
        <div className="tree-root-node">
          <Zap size={15} />
          <span>Target: {targetRole}</span>
        </div>

        <div className="tree-spine" aria-hidden="true" />

        <div className="tree-branches">
          <div className="tree-branch-col">
            <div className="tree-branch-label">Unlocked Core Skills</div>
            <div className="tree-node-stack">
              {coreNodes.map((n) => (
                <Link href={n.href} className="tree-node unlocked" key={n.id}>
                  <span className="tree-node-dot">
                    <Check size={12} />
                  </span>
                  <div>
                    <b>{n.name}</b>
                    <small>Unlocked · +{n.xpReward} XP</small>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="tree-branch-col">
            <div className="tree-branch-label">Priority Unlocks</div>
            <div className="tree-node-stack">
              {unlockNodes.map((n) => (
                <Link href={n.href} className={`tree-node ${n.status}`} key={n.id}>
                  <span className="tree-node-dot">
                    {n.status === "next" ? <Play size={11} fill="currentColor" /> : <Lock size={12} />}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>{n.name}</b>
                    <small>
                      {n.status === "next" ? "Up Next" : "Locked"} · +{n.xpReward} XP
                      {n.courseTitle ? ` · ${n.courseTitle}` : ""}
                    </small>
                  </div>
                  <ArrowRight size={13} style={{ flexShrink: 0 }} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
