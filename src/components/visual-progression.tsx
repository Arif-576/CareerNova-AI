"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Flame,
  FolderGit2,
  Gift,
  LoaderCircle,
  Lock,
  Play,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import islandFoundationsImg from "@/assets/images/island_foundations_1797860467472.jpg";
import islandSkillsImg from "@/assets/images/island_skills_1797860467725.jpg";
import islandProjectsImg from "@/assets/images/island_projects_1797860468837.jpg";
import islandInterviewImg from "@/assets/images/island_interview_1797860470361.jpg";
import islandKingdomImg from "@/assets/images/island_kingdom_1797860471010.jpg";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { useFirebaseCloud } from "@/components/firebase-provider";
import {
  loadRoadmapCompletionsFromCloud,
  sanitizeFirestoreId,
  saveRoadmapCompletionToCloud,
} from "@/lib/firestore-sync";
import type { JourneyLevelRuntime, JourneyProgressSnapshot } from "@/lib/journey-roadmap";
import type {
  DailyQuest,
  GamificationBadge,
  GamificationLevelNode,
  MentorSynthesis,
  RewardItem,
  SkillBundle,
  SkillTreeNode,
  WeeklyChallenge,
} from "@/lib/mentor-context";

const STREAK_KEY = "careernova_daily_streak_v1";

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
  journey,
  badges = [],
  compact = false,
  vertical = false,
  onGamificationUpdate,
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
  journey?: JourneyProgressSnapshot;
  badges?: GamificationBadge[];
  compact?: boolean;
  vertical?: boolean;
  onGamificationUpdate?: (next: MentorSynthesis["gamification"]) => void;
}) {
  const { user: cloudUser, authReady: cloudAuthReady, signInWithGoogle } = useFirebaseCloud();
  const [localCompletedKeys, setLocalCompletedKeys] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const lvl of journey?.levels || []) {
      for (const k of lvl.completedTaskKeys || []) initial.add(k);
    }
    return initial;
  });
  const [savingTaskKey, setSavingTaskKey] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    | { kind: "idle" }
    | { kind: "saving"; taskTitle: string }
    | { kind: "saved"; message: string; durable: boolean }
    | {
        kind: "error";
        message: string;
        retry: { taskKey: string; levelNumber: number; taskTitle: string; taskXp: number };
      }
  >({ kind: "idle" });
  const [storageMode, setStorageMode] = useState<"supabase" | "local-dev-fallback" | "unavailable" | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedLevel, setSelectedLevel] = useState<number>(
    () =>
      journey?.levels.find((l) => l.status === "active")?.level ||
      levels.find((l) => l.status === "active")?.level ||
      levels[0]?.level ||
      1,
  );
  const [playingVideoLevel, setPlayingVideoLevel] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<{ title: string; subtitle: string; big: boolean } | null>(null);
  const [confettiSeed, setConfettiSeed] = useState(0);
  const [clientStreak, setClientStreak] = useState(streakDays);
  const [liveXp, setLiveXp] = useState(xp);
  const [liveLevel, setLiveLevel] = useState(level);
  const [liveLevelTitle, setLiveLevelTitle] = useState(levelTitle);
  const [liveNextLevelXp, setLiveNextLevelXp] = useState(nextLevelXp);
  const [liveLevelPct, setLiveLevelPct] = useState(levelProgressPct);
  const [liveJourney, setLiveJourney] = useState<JourneyProgressSnapshot | undefined>(journey);
  const [liveBadges, setLiveBadges] = useState<GamificationBadge[]>(badges);

  useEffect(() => {
    setLiveXp(xp);
    setLiveLevel(level);
    setLiveLevelTitle(levelTitle);
    setLiveNextLevelXp(nextLevelXp);
    setLiveLevelPct(levelProgressPct);
    setLiveBadges(badges);
    if (journey) {
      setLiveJourney(journey);
      const merged = new Set<string>();
      for (const lvl of journey.levels) {
        for (const k of lvl.completedTaskKeys) merged.add(k);
      }
      setLocalCompletedKeys(merged);
    }
  }, [xp, level, levelTitle, nextLevelXp, levelProgressPct, journey, badges]);

  // Hydrate durable completions directly from Firebase Firestore when Cloud Save is signed in.
  useEffect(() => {
    if (!cloudAuthReady || !cloudUser) return;
    let cancelled = false;
    loadRoadmapCompletionsFromCloud(cloudUser.uid)
      .then((rows) => {
        if (cancelled || !rows.length) return;
        const cloudKeySet = new Set(rows.map((r) => r.taskKey));
        setLocalCompletedKeys((prev) => {
          const next = new Set(prev);
          for (const k of cloudKeySet) next.add(k);
          for (const lvl of liveJourney?.levels || []) {
            for (const t of lvl.tasks) {
              if (cloudKeySet.has(sanitizeFirestoreId(t.key))) next.add(t.key);
            }
          }
          return next;
        });
        const cloudXp = rows.reduce((sum, r) => sum + (Number(r.xpAwarded) || 0), 0);
        if (cloudXp > 0) setLiveXp((prev) => Math.max(prev, xp + cloudXp));
      })
      .catch(() => {
        // Error already logged cleanly by handleFirestoreError.
      });
    return () => {
      cancelled = true;
    };
  }, [cloudAuthReady, cloudUser, liveJourney, xp]);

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

  const ISLAND_META: Record<number, { src: string; alt: string; label: string }> = {
    1: { src: islandFoundationsImg.src, alt: "Level 1 Foundations green mountain floating island", label: "Foundations" },
    2: { src: islandSkillsImg.src, alt: "Level 2 Skill Development campsite floating island", label: "Skill Development" },
    3: { src: islandProjectsImg.src, alt: "Level 3 Build Projects floating island", label: "Build Projects" },
    4: { src: islandInterviewImg.src, alt: "Level 4 Interview Preparation mountain floating island", label: "Interview Preparation" },
    5: { src: islandKingdomImg.src, alt: "Level 5 Dream Career castle floating island", label: "Dream Career" },
  };

  function triggerCelebration(title: string, subtitle: string, big: boolean) {
    setCelebration({ title, subtitle, big });
    setConfettiSeed((s) => s + 1);
    setTimeout(() => {
      setCelebration((prev) => (prev?.title === title ? null : prev));
    }, 4200);
  }

  async function completeTask(taskKey: string, levelNumber: number, taskTitle: string, taskXp: number) {
    const safeKey = sanitizeFirestoreId(taskKey);
    if (localCompletedKeys.has(taskKey) || localCompletedKeys.has(safeKey)) {
      setSaveStatus({
        kind: "saved",
        message: `Already saved · duplicate XP prevented for "${taskTitle}".`,
        durable: Boolean(cloudUser) || storageMode !== "local-dev-fallback",
      });
      return;
    }

    setSavingTaskKey(taskKey);
    setErrorMsg("");
    setSaveStatus({ kind: "saving", taskTitle });
    try {
      // Primary durable cloud persistence via Firebase Firestore when connected.
      if (cloudUser) {
        const cloudRes = await saveRoadmapCompletionToCloud(cloudUser.uid, {
          taskKey,
          level: levelNumber,
          xpAwarded: taskXp,
          taskTitle,
        });
        setStorageMode("supabase");
        setLocalCompletedKeys((prev) => {
          const next = new Set(prev);
          next.add(taskKey);
          next.add(cloudRes.safeTaskKey);
          return next;
        });
        if (!cloudRes.alreadyCompleted) {
          setLiveXp((prev) => prev + taskXp);
        }
        setSaveStatus({
          kind: "saved",
          message: cloudRes.alreadyCompleted
            ? `Saved successfully · duplicate XP prevented for "${taskTitle}".`
            : "Saved successfully",
          durable: true,
        });
        triggerCelebration(
          cloudRes.alreadyCompleted ? "Already saved ✓" : `+${taskXp} XP Saved!`,
          cloudRes.alreadyCompleted
            ? `Duplicate XP prevented for "${taskTitle}".`
            : `Completed "${taskTitle}" · permanently saved to Cloud Firestore.`,
          false,
        );
        // Best-effort mirror to existing server API without failing the durable save.
        void fetch("/api/roadmap-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskKey, level: levelNumber }),
        }).catch(() => {});
        return;
      }

      const res = await fetch("/api/roadmap-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskKey, level: levelNumber }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Unable to save. Retry.");
      }

      const isDurable = data.durable !== false && data.storageMode !== "local-dev-fallback";
      if (data.storageMode) setStorageMode(data.storageMode);

      const nextKeys = new Set<string>(
        Array.isArray(data.completedTaskKeys) ? data.completedTaskKeys : [...localCompletedKeys, taskKey],
      );
      setLocalCompletedKeys(nextKeys);

      if (data.gamification) {
        setLiveXp(data.gamification.xp);
        setLiveLevel(data.gamification.level);
        setLiveLevelTitle(data.gamification.levelTitle);
        setLiveNextLevelXp(data.gamification.nextLevelXp);
        setLiveLevelPct(data.gamification.levelProgressPct);
        setLiveBadges(data.gamification.badges || []);
        if (data.gamification.journey) {
          setLiveJourney(data.gamification.journey);
        }
        onGamificationUpdate?.(data.gamification);
      }

      if (data.alreadyCompleted) {
        setSaveStatus({
          kind: "saved",
          message: `Saved successfully · duplicate XP prevented for "${taskTitle}".`,
          durable: isDurable,
        });
        triggerCelebration("Already saved ✓", `Duplicate XP prevented for "${taskTitle}".`, false);
      } else if (data.levelJustCompleted) {
        const meta = ISLAND_META[levelNumber];
        setSaveStatus({
          kind: "saved",
          message: isDurable
            ? "Saved successfully"
            : "Saved to temporary preview only — click Enable Cloud Save (no key needed) to save permanently.",
          durable: isDurable,
        });
        triggerCelebration(
          `Level ${levelNumber} Cleared! +${data.xpAwarded || taskXp} XP`,
          isDurable
            ? `You conquered ${meta?.label || `Level ${levelNumber}`}! Next island unlocked.`
            : "Stored in temporary preview until you enable Cloud Save (no key needed).",
          true,
        );
      } else {
        setSaveStatus({
          kind: "saved",
          message: isDurable
            ? "Saved successfully"
            : "Saved to temporary preview only — click Enable Cloud Save (no key needed) to save permanently.",
          durable: isDurable,
        });
        triggerCelebration(
          `+${data.xpAwarded || taskXp} XP`,
          isDurable
            ? `Completed "${taskTitle}" · saved to your account.`
            : `Completed "${taskTitle}" · enable Cloud Save to keep permanently.`,
          false,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unable to save. Retry.";
      setErrorMsg(msg);
      setSaveStatus({
        kind: "error",
        message: "Unable to save. Retry.",
        retry: { taskKey, levelNumber, taskTitle, taskXp },
      });
    } finally {
      setSavingTaskKey(null);
    }
  }

  const resolvedLevels = (liveJourney?.levels || []).map((lvl) => {
    const completedCount = lvl.tasks.filter((t) => localCompletedKeys.has(t.key)).length;
    const progressPct = lvl.status === "completed" ? 100 : Math.round((completedCount / Math.max(1, lvl.tasks.length)) * 100);
    return { ...lvl, completedCount, progressPct };
  });

  const activeDetail: JourneyLevelRuntime | undefined =
    resolvedLevels.find((l) => l.level === selectedLevel) || resolvedLevels[0];

  const fallbackNode = levels.find((l) => l.level === selectedLevel) || levels[0];
  const displayPct = Math.max(8, Math.min(100, liveLevelPct));
  const totalTasksDone = resolvedLevels.reduce((s, l) => s + l.completedCount, 0);
  const totalTasksAll = resolvedLevels.reduce((s, l) => s + l.tasks.length, 0);
  const overallJourneyPct = totalTasksAll > 0 ? Math.round((totalTasksDone / totalTasksAll) * 100) : 0;

  return (
    <section className="island-roadmap-panel" aria-label="Interactive floating-island career journey map">
      <div className="island-roadmap-head">
        <div>
          <h2>
            <span aria-hidden="true">🚀</span> Your Career <span>Roadmap</span>
          </h2>
          <div className="xp-bar-wrap" style={{ marginTop: 6 }}>
            <span className="xp-eyebrow" style={{ margin: 0 }}>
              LVL {liveLevel} · {liveLevelTitle.toUpperCase()}
            </span>
            <div
              className="xp-bar-track"
              role="progressbar"
              aria-valuenow={displayPct}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{ width: "min(190px, 44vw)" }}
            >
              <i className="xp-bar-fill" style={{ width: `${displayPct}%` }} />
            </div>
            <span className="xp-tabular">
              {liveXp} / {liveNextLevelXp} XP
            </span>
            {totalTasksAll > 0 && (
              <span className="journey-overall-chip xp-tabular">
                {overallJourneyPct}% Journey ({totalTasksDone}/{totalTasksAll})
              </span>
            )}
          </div>
        </div>

        <div className="gamify-pills-row">
          <div className="streak-chip" title="Daily CareerNova streak">
            <Flame size={14} />
            <span className="xp-tabular">Day {clientStreak} Streak</span>
          </div>
          {!compact &&
            liveBadges.slice(0, 3).map((b) => (
              <div
                key={b.id}
                className={`badge-item ${b.earned ? "earned achievement-pop" : "locked"}`}
                title={b.hint}
              >
                <Award size={14} />
                <span>{b.title}</span>
              </div>
            ))}
        </div>
      </div>

      {/* Completion Celebration Toast + Pure CSS Confetti Burst */}
      {celebration && (
        <div
          key={confettiSeed}
          className={`celebration-banner ${celebration.big ? "big" : ""}`}
          role="status"
          aria-live="polite"
        >
          <div className="confetti-burst" aria-hidden="true">
            {Array.from({ length: 14 }).map((_, i) => (
              <i key={i} className={`confetti-piece c-${i % 6}`} style={{ ["--idx" as string]: i }} />
            ))}
          </div>
          <div className="celebration-banner-copy">
            <span className="celebration-icon" aria-hidden="true">
              {celebration.big ? <Trophy size={18} /> : <Sparkles size={16} />}
            </span>
            <div>
              <strong>{celebration.title}</strong>
              <small>{celebration.subtitle}</small>
            </div>
          </div>
          <button
            type="button"
            className="celebration-close"
            onClick={() => setCelebration(null)}
            aria-label="Dismiss celebration"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {saveStatus.kind === "saving" && (
        <div className="job-notice" role="status" aria-live="polite" style={{ marginBottom: 10 }}>
          <span>
            <LoaderCircle size={13} className="spin" style={{ verticalAlign: "middle", marginRight: 6 }} />
            Saving...
          </span>
        </div>
      )}

      {saveStatus.kind === "saved" && (
        <div
          className="job-notice"
          role="status"
          aria-live="polite"
          style={{
            marginBottom: 10,
            borderColor: saveStatus.durable ? "var(--success-border)" : "var(--warning-border, #f59e0b)",
            background: saveStatus.durable ? "var(--success-bg)" : "rgba(245, 158, 11, 0.12)",
            color: saveStatus.durable ? "var(--success-text)" : "#92400e",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span>{saveStatus.message}</span>
            {!saveStatus.durable && !cloudUser && (
              <button
                type="button"
                className="show-more-btn"
                style={{ minHeight: 26, padding: "0 10px", fontSize: 12 }}
                onClick={() => void signInWithGoogle()}
              >
                Enable Cloud Save
              </button>
            )}
          </span>
          <button type="button" onClick={() => setSaveStatus({ kind: "idle" })} aria-label="Dismiss save status">
            ×
          </button>
        </div>
      )}

      {saveStatus.kind === "error" && (
        <div
          className="form-error"
          role="alert"
          style={{
            marginBottom: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span>
            {saveStatus.message} {errorMsg && errorMsg !== saveStatus.message ? `(${errorMsg})` : ""}
          </span>
          <button
            type="button"
            className="show-more-btn"
            style={{ minHeight: 28, padding: "0 10px", fontSize: 12 }}
            onClick={() =>
              void completeTask(
                saveStatus.retry.taskKey,
                saveStatus.retry.levelNumber,
                saveStatus.retry.taskTitle,
                saveStatus.retry.taskXp,
              )
            }
          >
            Retry
          </button>
        </div>
      )}

      {/* Illustrated Floating-Island 5-Level Career Journey Map */}
      <div className="island-stage-wrap">
        <div
          className={`island-journey-grid ${vertical ? "vertical" : ""}`}
          role="list"
          aria-label="Floating-island career roadmap levels"
        >
          {!vertical && (
            <svg
              className="island-connector-svg"
              viewBox="0 0 800 84"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="roadmapArc1" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#4f7cff" />
                </linearGradient>
                <linearGradient id="roadmapArc2" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#4f7cff" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
                <linearGradient id="roadmapArc3" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
                <linearGradient id="roadmapArc4" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#ec4899" />
                  <stop offset="100%" stopColor="#fb923c" />
                </linearGradient>
              </defs>
              <path
                d="M44 50 C105 12, 165 12, 224 50"
                fill="none"
                stroke="url(#roadmapArc1)"
                strokeWidth="3"
                strokeDasharray="6 7"
                strokeLinecap="round"
                opacity="0.82"
              />
              <path
                d="M224 50 C285 80, 342 80, 400 46"
                fill="none"
                stroke="url(#roadmapArc2)"
                strokeWidth="3"
                strokeDasharray="6 7"
                strokeLinecap="round"
                opacity="0.72"
              />
              <path
                d="M400 46 C460 12, 520 12, 578 46"
                fill="none"
                stroke="url(#roadmapArc3)"
                strokeWidth="3"
                strokeDasharray="6 7"
                strokeLinecap="round"
                opacity="0.64"
              />
              <path
                d="M578 46 C638 80, 698 80, 756 44"
                fill="none"
                stroke="url(#roadmapArc4)"
                strokeWidth="3"
                strokeDasharray="6 7"
                strokeLinecap="round"
                opacity="0.64"
              />
            </svg>
          )}

          {levels.map((node) => {
            const detail = resolvedLevels.find((l) => l.level === node.level);
            const status = detail?.status || node.status;
            const isCompleted = status === "completed";
            const isActive = status === "active";
            const stateClass = isCompleted ? "completed" : isActive ? "active" : "locked";
            const isSelected = selectedLevel === node.level;
            const meta = ISLAND_META[node.level] || ISLAND_META[1];
            const pct = detail?.progressPct ?? (isCompleted ? 100 : 0);

            return (
              <button
                key={node.level}
                type="button"
                role="listitem"
                onClick={() => {
                  setSelectedLevel(node.level);
                  setPlayingVideoLevel(null);
                }}
                className={`island-node-btn ${stateClass} ${isSelected ? "selected" : ""}`}
                aria-label={`Level ${node.level}: ${meta.label} (${stateClass}, ${pct}% complete)`}
                aria-pressed={isSelected}
              >
                <div className={`island-art-frame ${stateClass}`}>
                  <img
                    src={meta.src}
                    alt={meta.alt}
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
                <span className="island-level-sub">{meta.label}</span>
                <div className="island-mini-progress" aria-hidden="true">
                  <i style={{ width: `${pct}%` }} />
                </div>
                <span className="island-xp-tag">
                  {isCompleted ? "Cleared ✓" : `${pct}% · +${node.xpReward} XP`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rich Interactive Level Details Panel */}
      {activeDetail ? (
        <div
          className={`level-detail-panel ${activeDetail.status}`}
          role="region"
          aria-label={`Level ${activeDetail.level} details: ${activeDetail.title}`}
        >
          <div className="level-detail-head">
            <div className="level-detail-title-group">
              <div className="level-detail-eyebrow-row">
                <span className={`level-status-pill ${activeDetail.status}`}>
                  {activeDetail.status === "completed" ? (
                    <>
                      <Check size={12} strokeWidth={3} /> Completed
                    </>
                  ) : activeDetail.status === "active" ? (
                    <>
                      <Sparkles size={12} /> Active Mission
                    </>
                  ) : (
                    <>
                      <Lock size={11} /> Locked · Preview
                    </>
                  )}
                </span>
                <span className="level-meta-chip xp-tabular">
                  <Trophy size={12} /> +{activeDetail.xpReward} XP
                </span>
                <span className="level-meta-chip">
                  <Clock3 size={12} /> {activeDetail.estimatedTime}
                </span>
                <span className="level-meta-chip">
                  <Award size={12} /> Reward: {activeDetail.rewardBadge}
                </span>
              </div>
              <h3>
                {activeDetail.emoji} Level {activeDetail.level}: {activeDetail.title}
              </h3>
              <p>{activeDetail.subtitle}</p>
            </div>

            <div className="level-progress-box">
              <div className="level-progress-labels xp-tabular">
                <span>Level Progress</span>
                <b>{activeDetail.progressPct}%</b>
              </div>
              <div
                className="level-progress-track"
                role="progressbar"
                aria-valuenow={activeDetail.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <i style={{ width: `${activeDetail.progressPct}%` }} />
              </div>
              <small className="xp-tabular">
                {activeDetail.completedCount} of {activeDetail.tasks.length} tasks saved · {activeDetail.earnedXp} XP earned
              </small>
            </div>
          </div>

          {/* Required Skills */}
          <div className="level-skills-row" aria-label="Skills required">
            <span className="level-section-label">Skills required</span>
            <div className="level-skills-chips">
              {activeDetail.requiredSkills.map((sk) => (
                <span key={sk} className="level-skill-chip">
                  {sk}
                </span>
              ))}
            </div>
          </div>

          {/* Two-Column Body: Checklist vs Course Video + Resources + Project */}
          <div className="level-detail-grid">
            {/* Left Column: Persistent Interactive Checklist */}
            <div className="level-checklist-card">
              <div className="level-card-head">
                <strong>Learning Tasks Checklist</strong>
                <span className="xp-tabular">
                  {activeDetail.completedCount}/{activeDetail.tasks.length} done
                </span>
              </div>

              <ul className="level-task-list">
                {activeDetail.tasks.map((task) => {
                  const done = localCompletedKeys.has(task.key);
                  const isSaving = savingTaskKey === task.key;
                  return (
                    <li key={task.key} className={`level-task-item ${done ? "done" : ""}`}>
                      <button
                        type="button"
                        className={`level-task-check ${done ? "done" : ""}`}
                        onClick={() => void completeTask(task.key, activeDetail.level, task.title, task.xp)}
                        disabled={done || isSaving}
                        aria-label={done ? `${task.title} completed` : `Mark "${task.title}" complete for +${task.xp} XP`}
                        aria-pressed={done}
                      >
                        {isSaving ? (
                          <LoaderCircle size={13} className="spin" />
                        ) : done ? (
                          <Check size={13} strokeWidth={3} />
                        ) : null}
                      </button>

                      <div className="level-task-copy">
                        <div className="level-task-top">
                          <b>{task.title}</b>
                          <span className="level-task-xp xp-tabular">
                            {done ? "Saved ✓" : `+${task.xp} XP`}
                          </span>
                        </div>
                        <p>{task.description}</p>
                        <div className="level-task-foot">
                          <span>
                            <Clock3 size={11} /> {task.estimatedMinutes} min
                          </span>
                          {!done && (
                            <button
                              type="button"
                              className="level-task-inline-btn"
                              disabled={isSaving}
                              onClick={() => void completeTask(task.key, activeDetail.level, task.title, task.xp)}
                            >
                              {isSaving ? "Saving…" : "Mark Complete"}
                            </button>
                          )}
                          <Link href={task.href} className="level-task-open">
                            Open <ArrowRight size={11} />
                          </Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Right Column: Course Video, Resources & Practice Project */}
            <div className="level-resources-col">
              <div className="level-video-card">
                <div className="level-card-head">
                  <strong>Course Video</strong>
                  <span>{activeDetail.course.difficulty}</span>
                </div>
                <CourseThumbnailVideo
                  title={activeDetail.course.title}
                  videoTitle={activeDetail.course.videoTitle}
                  videoUrl={activeDetail.course.videoUrl}
                  duration={activeDetail.course.duration}
                  difficulty={activeDetail.course.difficulty}
                  provider={activeDetail.course.provider}
                  path={activeDetail.course.path}
                  thumbnailKey={activeDetail.course.thumbnailKey}
                  playing={playingVideoLevel === activeDetail.level}
                  onTogglePlay={(next) => setPlayingVideoLevel(next ? activeDetail.level : null)}
                  compact
                />
                <div className="level-video-meta">
                  <b>{activeDetail.course.title}</b>
                  <small>
                    {activeDetail.course.provider} · {activeDetail.course.duration}
                  </small>
                </div>
              </div>

              <div className="level-sub-card">
                <div className="level-card-head">
                  <strong>
                    <BookOpen size={14} color="var(--blue)" /> Learning Resources
                  </strong>
                </div>
                <div className="level-res-list">
                  {activeDetail.resources.map((res) => {
                    const isExternal = /^https?:\/\//i.test(res.url);
                    return isExternal ? (
                      <a
                        key={res.label}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="level-res-link"
                      >
                        <div>
                          <b>{res.label}</b>
                          <small>
                            {res.provider} · {res.type}
                          </small>
                        </div>
                        <ExternalLink size={13} />
                      </a>
                    ) : (
                      <Link key={res.label} href={res.url} className="level-res-link">
                        <div>
                          <b>{res.label}</b>
                          <small>
                            {res.provider} · {res.type}
                          </small>
                        </div>
                        <ArrowRight size={13} />
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="level-sub-card project">
                <div className="level-card-head">
                  <strong>
                    <FolderGit2 size={14} color="var(--violet)" /> Practice Project
                  </strong>
                </div>
                <b className="level-project-title">{activeDetail.practiceProject.title}</b>
                <p className="level-project-desc">{activeDetail.practiceProject.deliverable}</p>
              </div>
            </div>
          </div>

          {/* Exact 4 Primary Action Buttons */}
          <div className="level-action-bar">
            <a
              href={activeDetail.course.url}
              target="_blank"
              rel="noreferrer"
              className="button button-primary"
            >
              <BookOpen size={15} /> Start Learning
            </a>
            <button
              type="button"
              className="button button-secondary"
              onClick={() =>
                setPlayingVideoLevel((curr) => (curr === activeDetail.level ? null : activeDetail.level))
              }
            >
              <Play size={14} fill="currentColor" />{" "}
              {playingVideoLevel === activeDetail.level ? "Hide Video" : "Watch Video"}
            </button>
            <Link href={activeDetail.practiceProject.href} className="button button-secondary">
              <FolderGit2 size={14} /> Open Project
            </Link>
            <button
              type="button"
              className={`button ${activeDetail.nextTask ? "button-emerald" : "button-secondary"}`}
              disabled={!activeDetail.nextTask || savingTaskKey !== null}
              onClick={() => {
                if (activeDetail.nextTask) {
                  void completeTask(
                    activeDetail.nextTask.key,
                    activeDetail.level,
                    activeDetail.nextTask.title,
                    activeDetail.nextTask.xp,
                  );
                }
              }}
            >
              {savingTaskKey ? (
                <>
                  <LoaderCircle size={14} className="spin" /> Saving…
                </>
              ) : activeDetail.nextTask ? (
                <>
                  <CheckCircle2 size={15} /> Mark Complete (+{activeDetail.nextTask.xp} XP)
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} /> Level Complete ✓
                </>
              )}
            </button>
          </div>
        </div>
      ) : fallbackNode ? (
        <div className="island-inspector">
          <div className="island-inspector-copy">
            <h3>
              {fallbackNode.emoji} Level {fallbackNode.level}: {fallbackNode.title}
            </h3>
            <p>
              {fallbackNode.landmark} · {fallbackNode.subtitle} · Reward: <strong>{fallbackNode.rewardBadge}</strong>
            </p>
          </div>
          <Link
            href={fallbackNode.href}
            className="button button-primary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
          >
            Start Learning <ArrowRight size={13} />
          </Link>
        </div>
      ) : null}

      {/* Quests & Rewards System */}
      {!compact && (quests.length > 0 || rewards.length > 0 || weeklyChallenge) && (
        <div className="quests-rewards-grid">
          {quests.length > 0 && (
            <div className="quest-board">
              <div className="quest-board-head">
                <strong>⚡ Active Quests</strong>
                <span>Synced with your real career actions</span>
              </div>
              <div className="quest-list">
                {quests.map((q) => {
                  const questKey = `custom-roadmap:${q.id}`;
                  const done = q.completed || localCompletedKeys.has(questKey);
                  return (
                    <div className={`quest-row ${done ? "done" : ""}`} key={q.id}>
                      <button
                        type="button"
                        className={`quest-check-btn ${done ? "done" : ""}`}
                        onClick={() => void completeTask(questKey, 2, q.title, 25)}
                        disabled={done || savingTaskKey === questKey}
                        aria-label={`${done ? "Completed" : "Complete"} quest: ${q.title}`}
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
                      <Link
                        href={q.href}
                        className="show-more-btn"
                        style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                      >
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
                <Link
                  href={weeklyChallenge.href}
                  className="show-more-btn"
                  style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                >
                  {weeklyChallenge.ctaLabel} <ArrowRight size={12} />
                </Link>
              </div>
            )}

            {rewards.length > 0 && (
              <div className="rewards-shelf" aria-label="Career Rewards">
                {rewards.map((rw) => {
                  const active = rw.unlocked || liveXp >= rw.xpRequired;
                  return (
                    <div
                      key={rw.id}
                      className={`reward-tile ${active ? "unlocked achievement-pop" : "locked"}`}
                    >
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
