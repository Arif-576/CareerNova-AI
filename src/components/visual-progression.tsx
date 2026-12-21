"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock3,
  ExternalLink,
  Flame,
  FolderGit2,
  Gift,
  Lock,
  Play,
  Sparkles,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import islandFoundationsImg from "@/assets/images/island_foundations_1797860467472.jpg";
import islandSkillsImg from "@/assets/images/island_skills_1797860467725.jpg";
import islandProjectsImg from "@/assets/images/island_projects_1797860468837.jpg";
import islandInterviewImg from "@/assets/images/island_interview_1797860470361.jpg";
import islandKingdomImg from "@/assets/images/island_kingdom_1797860471010.jpg";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import type {
  DailyQuest,
  GamificationBadge,
  GamificationLevelNode,
  RewardItem,
  SkillBundle,
  SkillTreeNode,
  WeeklyChallenge,
} from "@/lib/mentor-context";

const STREAK_KEY = "careernova_daily_streak_v1";
const QUESTS_KEY = "careernova_claimed_quests_v1";

const ISLAND_ART: Record<number, { src: string; alt: string; label: string }> = {
  1: { src: islandFoundationsImg.src, alt: "Foundations floating island", label: "Foundations" },
  2: { src: islandSkillsImg.src, alt: "Skill Development camp floating island", label: "Skill Development" },
  3: { src: islandProjectsImg.src, alt: "Projects launch floating island", label: "Projects" },
  4: { src: islandInterviewImg.src, alt: "Interview Prep crystal floating island", label: "Interview Prep" },
  5: { src: islandKingdomImg.src, alt: "Dream Job castle floating island", label: "Dream Job" },
};

export function LandmarkIllustration({
  level,
  stateClass,
}: {
  level: number;
  stateClass: "completed" | "active" | "locked";
}) {
  const accent =
    stateClass === "completed" ? "#10b981" : stateClass === "active" ? "#2563eb" : "#94a3b8";
  const accent2 =
    stateClass === "completed" ? "#06b6d4" : stateClass === "active" ? "#7c3aed" : "#64748b";

  if (level === 1) {
    // 🏠 Beginner Camp: scenic ridge + tent + star beacon
    return (
      <svg viewBox="0 0 180 68" className="landmark-svg" aria-hidden="true">
        <defs>
          <linearGradient id="campGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
            <stop offset="100%" stopColor={accent2} stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="180" height="68" rx="10" fill="url(#campGrad)" />
        <path d="M0 58 L38 30 L72 50 L114 22 L152 46 L180 34 L180 68 L0 68 Z" fill={accent} fillOpacity="0.16" />
        <path d="M56 54 L86 22 L116 54 Z" fill={accent} fillOpacity="0.88" />
        <path d="M86 22 L100 54 L86 54 Z" fill={accent2} fillOpacity="0.7" />
        <path d="M80 54 L86 38 L92 54 Z" fill="#ffffff" fillOpacity="0.92" />
        <circle cx="144" cy="18" r="6" fill="#fbbf24" />
        <circle cx="28" cy="20" r="3" fill={accent2} fillOpacity="0.55" />
      </svg>
    );
  }

  if (level === 2) {
    // ⚔️ Skill Forest: layered trees + glowing skill orbs
    return (
      <svg viewBox="0 0 180 68" className="landmark-svg" aria-hidden="true">
        <defs>
          <linearGradient id="forestGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="180" height="68" rx="10" fill="url(#forestGrad)" />
        <path d="M28 56 L44 22 L60 56 Z" fill="#059669" fillOpacity="0.65" />
        <path d="M62 56 L84 14 L106 56 Z" fill={accent} fillOpacity="0.9" />
        <path d="M104 56 L124 20 L144 56 Z" fill={accent2} fillOpacity="0.72" />
        <path d="M136 56 L152 28 L168 56 Z" fill="#059669" fillOpacity="0.55" />
        <circle cx="84" cy="24" r="5" fill="#38bdf8" />
        <circle cx="124" cy="28" r="4" fill="#a78bfa" />
        <rect x="0" y="54" width="180" height="14" fill={accent} fillOpacity="0.18" />
      </svg>
    );
  }

  if (level === 3) {
    // 🚀 Project Launch Pad: launch gantry + ascending rocket + arc
    return (
      <svg viewBox="0 0 180 68" className="landmark-svg" aria-hidden="true">
        <defs>
          <linearGradient id="padGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="180" height="68" rx="10" fill="url(#padGrad)" />
        <path d="M22 58 Q90 10 162 24" fill="none" stroke={accent2} strokeWidth="2" strokeDasharray="4 4" />
        <rect x="40" y="50" width="100" height="8" rx="4" fill={accent} fillOpacity="0.28" />
        <path d="M90 12 C98 20 100 32 98 44 L82 44 C80 32 82 20 90 12 Z" fill={accent} />
        <path d="M82 36 L72 46 L82 44 Z" fill={accent2} />
        <path d="M98 36 L108 46 L98 44 Z" fill={accent2} />
        <circle cx="90" cy="27" r="4" fill="#ffffff" />
        <path d="M85 45 L90 56 L95 45 Z" fill="#f97316" />
      </svg>
    );
  }

  if (level === 4) {
    // 💼 Interview Arena: stage spotlight + mic/signal bars
    return (
      <svg viewBox="0 0 180 68" className="landmark-svg" aria-hidden="true">
        <defs>
          <linearGradient id="arenaGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.14" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="180" height="68" rx="10" fill="url(#arenaGrad)" />
        <path d="M90 6 L52 56 L128 56 Z" fill={accent} fillOpacity="0.16" />
        <rect x="44" y="42" width="10" height="14" rx="3" fill={accent} fillOpacity="0.5" />
        <rect x="60" y="32" width="10" height="24" rx="3" fill={accent} fillOpacity="0.72" />
        <rect x="110" y="28" width="10" height="28" rx="3" fill={accent2} fillOpacity="0.75" />
        <rect x="126" y="38" width="10" height="18" rx="3" fill={accent2} fillOpacity="0.52" />
        <rect x="82" y="18" width="16" height="24" rx="8" fill={accent} />
        <path d="M76 32 C76 42 104 42 104 32" fill="none" stroke={accent2} strokeWidth="2.5" strokeLinecap="round" />
        <line x1="90" y1="40" x2="90" y2="54" stroke={accent2} strokeWidth="2.5" />
      </svg>
    );
  }

  // 👑 Dream Job Kingdom: citadel + crown emblem
  return (
    <svg viewBox="0 0 180 68" className="landmark-svg" aria-hidden="true">
      <defs>
        <linearGradient id="kingdomGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#7c3aed" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="180" height="68" rx="10" fill="url(#kingdomGrad)" />
      <rect x="38" y="38" width="22" height="20" rx="2" fill={accent2} fillOpacity="0.45" />
      <rect x="120" y="38" width="22" height="20" rx="2" fill={accent2} fillOpacity="0.45" />
      <rect x="62" y="28" width="56" height="30" rx="3" fill={accent} fillOpacity="0.7" />
      <path d="M68 24 L74 12 L90 20 L106 12 L112 24 Z" fill="#fbbf24" />
      <circle cx="90" cy="11" r="3" fill="#fbbf24" />
      <path d="M84 58 L84 44 C84 40 96 40 96 44 L96 58 Z" fill="#ffffff" fillOpacity="0.92" />
    </svg>
  );
}

export function SkillBundleCard({
  bundle,
  compact = false,
}: {
  bundle: SkillBundle;
  compact?: boolean;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="skill-bundle-card" data-testid="skill-bundle-card">
      <div className="skill-bundle-top">
        <div>
          <span className="mentor-rec-cat">AUTO-PICKED SKILL PACK · {bundle.skill.toUpperCase()}</span>
          <h3>No manual search required</h3>
        </div>
        <Link href={bundle.href} className="quiet-link" style={{ fontSize: 12 }}>
          Open path <ArrowRight size={12} />
        </Link>
      </div>

      <div className={`skill-bundle-grid ${compact ? "compact" : ""}`}>
        <CourseThumbnailVideo
          title={bundle.bestVideo.title}
          videoTitle={bundle.bestVideo.title}
          videoUrl={bundle.bestVideo.url}
          duration={bundle.bestVideo.duration}
          difficulty={bundle.bestVideo.difficulty}
          provider={bundle.bestVideo.provider}
          path={bundle.bestVideo.path}
          thumbnailKey={bundle.bestVideo.thumbnailKey}
          playing={playing}
          onTogglePlay={setPlaying}
          compact={compact}
        />

        <div className="skill-bundle-facts">
          <div className="skill-fact-row">
            <BookOpen size={14} color="var(--blue)" />
            <div>
              <small>1. Best Course &amp; Video</small>
              <b>{bundle.bestCourse.title}</b>
              <span>
                {bundle.bestCourse.provider} · {bundle.bestCourse.difficulty}
              </span>
            </div>
          </div>

          <div className="skill-fact-row">
            <FolderGit2 size={14} color="var(--purple)" />
            <div>
              <small>2. Best Project</small>
              <b>{bundle.bestProject}</b>
            </div>
          </div>

          <div className="skill-fact-split">
            <div className="skill-fact-row">
              <Clock3 size={14} color="var(--cyan)" />
              <div>
                <small>3. Time Needed</small>
                <b>{bundle.estimatedTime.split("·")[0]?.trim() || bundle.estimatedTime}</b>
              </div>
            </div>

            <div className="skill-fact-row">
              <TrendingUp size={14} color="var(--emerald)" />
              <div>
                <small>4. Hiring Impact</small>
                <b style={{ color: "var(--emerald)" }}>{bundle.hiringImpact}</b>
              </div>
            </div>
          </div>

          <div className="ai-action-row" style={{ marginTop: 2 }}>
            <button
              type="button"
              className="button button-primary"
              onClick={() => setPlaying((v) => !v)}
              style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
            >
              <Play size={13} fill="currentColor" /> {playing ? "Close Player" : "▶ Start Video"}
            </button>
            <a
              href={bundle.bestCourse.url}
              target="_blank"
              rel="noreferrer"
              className="show-more-btn"
              style={{ minHeight: 36 }}
            >
              Course <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function LevelProgressionMap({
  xp,
  level,
  levelTitle,
  nextLevelXp,
  levelProgressPct,
  streakDays = 1,
  weeklyChallenge,
  quests = [],
  rewards = [],
  levels,
  badges = [],
  compact = false,
  vertical = false,
}: {
  xp: number;
  level: number;
  levelTitle: string;
  nextLevelXp: number;
  levelProgressPct: number;
  streakDays?: number;
  weeklyChallenge?: WeeklyChallenge;
  quests?: DailyQuest[];
  rewards?: RewardItem[];
  levels: GamificationLevelNode[];
  badges?: GamificationBadge[];
  compact?: boolean;
  vertical?: boolean;
}) {
  const [claimedIds, setClaimedIds] = useState<Record<number, boolean>>({});
  const [claimedQuests, setClaimedQuests] = useState<Record<string, boolean>>({});
  const [selectedLevel, setSelectedLevel] = useState<number>(
    () => levels.find((l) => l.status === "active")?.level || levels[0]?.level || 1,
  );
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

      const qRaw = localStorage.getItem(QUESTS_KEY);
      if (qRaw) {
        setClaimedQuests(JSON.parse(qRaw) as Record<string, boolean>);
      }
    } catch {
      setClientStreak(streakDays);
    }
  }, [streakDays]);

  const bonusLevelXp = Object.values(claimedIds).filter(Boolean).length * 25;
  const bonusQuestXp = quests.reduce(
    (sum, q) => sum + (claimedQuests[q.id] && !q.completed ? q.xpReward : 0),
    0,
  );
  const displayXp = xp + bonusLevelXp + bonusQuestXp;
  const displayPct = Math.max(8, Math.min(100, Math.round((displayXp / Math.max(1, nextLevelXp)) * 100)));

  function toggleLevelNode(node: GamificationLevelNode) {
    const nextClaimed = !claimedIds[node.level];
    setClaimedIds((prev) => ({ ...prev, [node.level]: nextClaimed }));
    if (nextClaimed) {
      setNotice(`${node.emoji} ${node.landmark} cleared! +${node.xpReward} XP · Unlocked ${node.rewardBadge}`);
      setTimeout(() => setNotice(""), 3200);
    }
  }

  function toggleQuest(quest: DailyQuest) {
    const nextVal = !claimedQuests[quest.id];
    const nextMap = { ...claimedQuests, [quest.id]: nextVal };
    setClaimedQuests(nextMap);
    try {
      localStorage.setItem(QUESTS_KEY, JSON.stringify(nextMap));
    } catch {}
    if (nextVal) {
      setNotice(`${quest.emoji} Quest Complete! +${quest.xpReward} XP · ${quest.rewardTitle}`);
      setTimeout(() => setNotice(""), 3200);
    }
  }

  const activeNode = levels.find((l) => l.level === selectedLevel) || levels[0];
  const activeDone = activeNode ? activeNode.status === "completed" || Boolean(claimedIds[activeNode.level]) : false;

  return (
    <section className="island-roadmap-panel" aria-label="Floating-island career roadmap and XP progression">
      <div className="island-roadmap-head">
        <div>
          <h2>
            <span aria-hidden="true">🚀</span> Your Career <span>Roadmap</span>
          </h2>
          <div className="xp-bar-wrap" style={{ marginTop: 6 }}>
            <span className="xp-eyebrow" style={{ margin: 0 }}>
              LVL {level} · {levelTitle.toUpperCase()}
            </span>
            <div
              className="xp-bar-track"
              role="progressbar"
              aria-valuenow={displayPct || levelProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ width: "min(180px, 44vw)" }}
            >
              <i className="xp-bar-fill" style={{ width: `${displayPct || levelProgressPct}%` }} />
            </div>
            <span className="xp-tabular">
              {displayXp} / {nextLevelXp} XP
            </span>
          </div>
        </div>

        <div className="gamify-pills-row">
          <div className="streak-chip" title="Daily CareerNova streak">
            <Flame size={14} />
            <span className="xp-tabular">Day {clientStreak} Streak</span>
          </div>
          {!compact &&
            badges.slice(0, 3).map((b) => (
              <div key={b.id} className={`badge-item ${b.earned ? "earned achievement-pop" : "locked"}`} title={b.hint}>
                <Award size={14} />
                <span>{b.title}</span>
              </div>
            ))}
        </div>
      </div>

      {notice && (
        <div className="celebration-toast achievement-pop" role="status" style={{ marginTop: 6 }}>
          <Sparkles size={14} /> {notice}
        </div>
      )}

      {/* Illustrated Floating-Island 5-Level Career Journey */}
      <div className="island-stage-wrap">
        <div
          className={`island-journey-grid ${vertical ? "vertical" : ""}`}
          role="list"
          aria-label="Floating-island career roadmap levels"
        >
          {!vertical && (
            <svg
              className="island-connector-svg"
              viewBox="0 0 800 72"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M40 44 Q140 8 220 44"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                opacity="0.72"
              />
              <path
                d="M220 44 Q310 68 400 42"
                fill="none"
                stroke="#4f7cff"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                opacity="0.58"
              />
              <path
                d="M400 42 Q495 10 580 42"
                fill="none"
                stroke="#8b5cf6"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                opacity="0.52"
              />
              <path
                d="M580 42 Q675 6 760 40"
                fill="none"
                stroke="#a855f7"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
          )}

          {levels.map((node) => {
            const isCompleted = node.status === "completed" || Boolean(claimedIds[node.level]);
            const isActive = !isCompleted && node.status === "active";
            const stateClass = isCompleted ? "completed" : isActive ? "active" : "locked";
            const isSelected = selectedLevel === node.level;
            const art = ISLAND_ART[node.level] || ISLAND_ART[1];

            return (
              <button
                key={node.level}
                type="button"
                role="listitem"
                onClick={() => setSelectedLevel(node.level)}
                className={`island-node-btn ${stateClass} ${isSelected ? "selected" : ""}`}
                aria-label={`Level ${node.level}: ${art.label} (${stateClass})`}
                aria-pressed={isSelected}
              >
                <div className="island-art-frame">
                  <img
                    src={art.src}
                    alt={art.alt}
                    className="island-art-img"
                    referrerPolicy="no-referrer"
                  />
                  <span className={`island-badge-dot ${stateClass}`} aria-hidden="true">
                    {isCompleted ? (
                      <Check size={13} strokeWidth={3} />
                    ) : isActive ? (
                      <Play size={11} fill="currentColor" />
                    ) : (
                      <Lock size={11} />
                    )}
                  </span>
                </div>
                <span className="island-level-title">Level {node.level}</span>
                <span className="island-level-sub">{art.label}</span>
                <span className="island-xp-tag">+{node.xpReward} XP</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Floating Island Inspector */}
      {activeNode && (
        <div className="island-inspector">
          <div className="island-inspector-copy">
            <h3>
              {activeNode.emoji} Level {activeNode.level}: {activeNode.title}
            </h3>
            <p>
              {activeNode.landmark} · {activeNode.subtitle} · Reward: <strong>{activeNode.rewardBadge}</strong>
            </p>
          </div>
          <div className="island-inspector-actions">
            <button
              type="button"
              className="show-more-btn"
              onClick={() => toggleLevelNode(activeNode)}
              aria-pressed={activeDone}
            >
              <Check size={13} /> {activeDone ? "Completed" : `Claim +${activeNode.xpReward} XP`}
            </button>
            <Link
              href={activeNode.href}
              className="button button-primary"
              style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
            >
              {activeDone ? "Review Level" : "Start Mission"} <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      )}

      {/* Quests & Rewards System */}
      {!compact && (quests.length > 0 || rewards.length > 0 || weeklyChallenge) && (
        <div className="quests-rewards-grid">
          {quests.length > 0 && (
            <div className="quest-board">
              <div className="quest-board-head">
                <strong>⚡ Active Quests</strong>
                <span>Complete quests to earn XP &amp; badges</span>
              </div>
              <div className="quest-list">
                {quests.map((q) => {
                  const done = q.completed || Boolean(claimedQuests[q.id]);
                  return (
                    <div className={`quest-row ${done ? "done" : ""}`} key={q.id}>
                      <button
                        type="button"
                        className={`quest-check-btn ${done ? "done" : ""}`}
                        onClick={() => toggleQuest(q)}
                        aria-label={`${done ? "Completed" : "Claim"} quest: ${q.title}`}
                        aria-pressed={done}
                      >
                        {done ? <Check size={12} /> : <span>{q.emoji}</span>}
                      </button>
                      <div className="quest-copy">
                        <b>{q.title}</b>
                        <small className="xp-tabular">
                          +{q.xpReward} XP · Reward: {q.rewardTitle}
                        </small>
                      </div>
                      <Link href={q.href} className="show-more-btn" style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}>
                        {done ? "Done" : q.ctaLabel} <ArrowRight size={12} />
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rewards-board">
            {weeklyChallenge && (
              <div className="weekly-challenge-bar" style={{ marginTop: 0 }}>
                <div className="weekly-challenge-copy">
                  <span className="weekly-challenge-icon" aria-hidden="true">
                    <Gift size={15} />
                  </span>
                  <div>
                    <strong>Weekly Boss Quest: {weeklyChallenge.title}</strong>
                    <small className="xp-tabular">
                      {weeklyChallenge.progress} / {weeklyChallenge.target} done · +{weeklyChallenge.rewardXp} Bonus XP
                    </small>
                  </div>
                </div>
                <Link href={weeklyChallenge.href} className="show-more-btn" style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}>
                  {weeklyChallenge.ctaLabel} <ArrowRight size={12} />
                </Link>
              </div>
            )}

            {rewards.length > 0 && (
              <div className="rewards-shelf" aria-label="Career Rewards">
                {rewards.map((rw) => {
                  const active = rw.unlocked || displayXp >= rw.xpRequired;
                  return (
                    <div key={rw.id} className={`reward-tile ${active ? "unlocked achievement-pop" : "locked"}`}>
                      <span className="reward-emoji" aria-hidden="true">
                        {rw.emoji}
                      </span>
                      <div>
                        <b>{rw.title}</b>
                        <small>{active ? rw.perk : `Unlock at ${rw.xpRequired} XP`}</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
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
  const defaultNode = unlockNodes.find((n) => n.bundle) || nodes.find((n) => n.bundle) || null;
  const [selectedId, setSelectedId] = useState<string>(defaultNode?.id || "");
  const selectedNode = nodes.find((n) => n.id === selectedId) || defaultNode;

  return (
    <section className="panel skill-tree-panel" aria-label="Visual career skill tree">
      <div className="panel-heading">
        <div>
          <h2>Visual Skill Tree</h2>
          <p>
            {unlockedCount}/{totalCount} unlocked · tap any skill for instant video, course &amp; project
          </p>
        </div>
        <Link className="quiet-link" href="/learning">
          All tracks <ArrowRight size={13} />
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
            <div className="tree-branch-label">Unlocked Core</div>
            <div className="tree-node-stack">
              {coreNodes.map((n) => (
                <button
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`tree-node unlocked ${selectedNode?.id === n.id ? "selected" : ""}`}
                  key={n.id}
                >
                  <span className="tree-node-dot">
                    <Check size={12} />
                  </span>
                  <div style={{ textAlign: "left" }}>
                    <b>{n.name}</b>
                    <small>Unlocked · +{n.xpReward} XP</small>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="tree-branch-col">
            <div className="tree-branch-label">Priority Unlocks</div>
            <div className="tree-node-stack">
              {unlockNodes.map((n) => (
                <button
                  type="button"
                  onClick={() => setSelectedId(n.id)}
                  className={`tree-node ${n.status} ${selectedNode?.id === n.id ? "selected" : ""}`}
                  key={n.id}
                >
                  <span className="tree-node-dot">
                    {n.status === "next" ? <Play size={11} fill="currentColor" /> : <Lock size={12} />}
                  </span>
                  <div style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                    <b>{n.name}</b>
                    <small>
                      {n.status === "next" ? "Up Next" : "Unlock"} · +{n.xpReward} XP
                    </small>
                  </div>
                  <ArrowRight size={13} style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {selectedNode?.bundle && <SkillBundleCard bundle={selectedNode.bundle} compact />}
      </div>
    </section>
  );
}
