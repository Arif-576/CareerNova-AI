"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Flame,
  FolderGit2,
  Info,
  Link2,
  LoaderCircle,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import nextMissionRocketImg from "@/assets/images/next_mission_rocket_1797860469293.jpg";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { useLanguage } from "@/components/language-provider";
import { LevelProgressionMap, VisualSkillTree } from "@/components/visual-progression";
import type { MentorSynthesis } from "@/lib/mentor-context";

type Data = {
  profile: any;
  metrics: { title: string; score: number | null; delta: string; tone: string }[];
  tasks: { title: string; href: string; tag: string }[];
  goals: any[];
  matches: any[];
  savedJobs?: { id: string; company: string; role_title: string; location: string; status: string }[];
  roadmapProgress?: { goal: string; horizon: string; milestoneCount: number; taskCount: number } | null;
  interviewSummary?: { sessions: number; latestScore: number | null };
  completedLearning?: { id: string; title: string; detail?: string }[];
  mentorSynthesis?: MentorSynthesis;
};

type MentorBrief = {
  label: string;
  headline: string;
  reason: string;
  expectedHiringImpact?: string;
  timeRequired?: string;
  nextAction?: string;
  confidenceLevel?: string;
  ctaLabel: string;
  href: string;
  position?: MentorSynthesis["position"];
  analysisSteps?: string[];
  topSkill?: string;
  topCourse?: MentorSynthesis["topCourse"];
  topProject?: MentorSynthesis["topProject"];
  topRoadmapStep?: MentorSynthesis["topRoadmapStep"];
  topJob?: MentorSynthesis["topJob"];
  confidence?: string;
  recommendations?: MentorSynthesis["recommendations"];
  gamification?: MentorSynthesis["gamification"];
  skillTree?: MentorSynthesis["skillTree"];
};

export function DashboardData() {
  const router = useRouter();
  const { t } = useLanguage();
  const [d, setD] = useState<Data | null>(null);
  const [brief, setBrief] = useState<MentorBrief | null>(null);
  const [quickUrl, setQuickUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [error, setError] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [showMoreBrief, setShowMoreBrief] = useState(false);
  const [showAllActions, setShowAllActions] = useState(false);
  const [playingTopVideo, setPlayingTopVideo] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then(async (r) => {
        const x = await r.json().catch(() => ({}));
        if (!r.ok) throw Error(x.error || "Could not load your dashboard.");
        return x;
      }),
      fetch("/api/mentor-brief")
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([dashData, briefData]) => {
        setD(dashData);
        if (briefData?.brief) setBrief(briefData.brief);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your dashboard."));
  }, []);

  async function quickImportRole(e: React.FormEvent) {
    e.preventDefault();
    const clean = quickUrl.trim();
    if (!clean) return;
    setImporting(true);
    setImportError("");
    try {
      const impRes = await fetch("/api/applications/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const impData = await impRes.json().catch(() => ({}));
      if (!impRes.ok) throw new Error(impData.error || "Could not read that job URL.");

      const imp = impData.imported || {};
      const createRes = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: imp.company || "Target Company",
          role_title: imp.role_title || "Target Role",
          location: imp.location || "",
          job_url: imp.job_url || clean,
          job_description: imp.job_description || "",
          next_action: imp.next_action || "Run role fit check",
          status: "researching",
        }),
      });
      const created = await createRes.json().catch(() => ({}));
      if (!createRes.ok) throw new Error(created.error || "Could not save imported role.");
      router.push(created.application?.id ? `/applications?focus=${created.application.id}` : "/applications");
    } catch (err) {
      setImportError(err instanceof Error ? err.message : "Could not import job URL.");
    } finally {
      setImporting(false);
    }
  }

  if (error) {
    return (
      <div className="page-wrap">
        <p className="form-error">We could not load your dashboard. Please try again.</p>
        <button
          className="button button-primary"
          onClick={() => location.reload()}
          style={{ minHeight: 40, padding: "0 16px", marginTop: 10 }}
        >
          Try again
        </button>
      </div>
    );
  }

  if (!d) {
    return (
      <div className="page-wrap">
        <div className="dashboard-skeleton" aria-label="Loading dashboard" aria-busy="true">
          <i />
          <i />
          <i />
          <i />
          <div />
          <div />
        </div>
      </div>
    );
  }

  const name = d.profile?.display_name?.split(" ")[0] || "there";
  const savedJobs = d.savedJobs || [];
  const matches = d.matches || [];
  const completedLearning = d.completedLearning || [];
  const synthesis = d.mentorSynthesis;
  const position = brief?.position || synthesis?.position;
  const hasScoreData = position?.hasScoreData ?? false;
  const scoreBreakdown = position?.scoreBreakdown || [];
  const overallScore = hasScoreData ? (position?.careerScore ?? 0) : 0;

  const topSkill = brief?.topSkill || synthesis?.topSkill || "your next skill";
  const topCourse = brief?.topCourse || synthesis?.topCourse;
  const topJob = brief?.topJob || synthesis?.topJob;
  const analysisSteps = brief?.analysisSteps || synthesis?.analysisSteps || [];
  const recommendations = brief?.recommendations || synthesis?.recommendations || [];
  const gamification = brief?.gamification || synthesis?.gamification;
  const skillTree = brief?.skillTree || synthesis?.skillTree;

  const primaryBundle =
    synthesis?.skillBundles?.[0] ||
    (topCourse
      ? {
          skill: topSkill,
          bestVideo: {
            title: topCourse.videoTitle,
            url: topCourse.videoUrl,
            provider: topCourse.provider,
            duration: topCourse.duration.split("·")[0]?.trim() || topCourse.duration,
            difficulty: topCourse.difficulty,
            thumbnailKey: topCourse.thumbnailKey || "software",
            path: topCourse.path,
          },
          bestCourse: {
            title: topCourse.title,
            provider: topCourse.provider,
            url: topCourse.url,
            duration: topCourse.duration,
            difficulty: topCourse.difficulty,
          },
          bestProject: topCourse.recommendedProject,
          estimatedTime: topCourse.duration,
          hiringImpact: `Closes ${topSkill} gap for ${position?.targetRole || "target roles"}`,
          href: `/learning?q=${encodeURIComponent(topSkill)}`,
        }
      : null);

  const primaryActionTitle = topCourse
    ? `Learn ${topSkill}: ${topCourse.title}`
    : brief?.nextAction || `Complete your ${topSkill} mission`;
  const timeNeededLine = topCourse?.duration.split("·")[0]?.trim() || brief?.timeRequired || "30–45 mins";
  const impactLine =
    primaryBundle?.hiringImpact || `Aligns skills toward ${topJob?.title || position?.targetRole || "target roles"}`;
  const whyLine =
    recommendations[0]?.why || `Closes your #1 skill gap (${topSkill}) for ${position?.targetRole || "your target role"}.`;

  const recommendedJobsList = savedJobs.length
    ? savedJobs.slice(0, 3).map((j) => ({
        id: j.id,
        title: j.role_title,
        company: j.company,
        location: j.location || "Remote",
        statusLabel: j.status,
        href: `/applications?focus=${j.id}`,
      }))
    : matches.length
      ? matches.slice(0, 3).map((m: any, idx: number) => ({
          id: m.id || `m-${idx}`,
          title: m.title || m.role_title || "Matched Role",
          company: m.company || "Featured Company",
          location: m.location || "Remote",
          statusLabel: typeof m.matchScore === "number" ? `${m.matchScore}% fit` : "Recommended",
          href: "/applications?discover=1",
        }))
      : [];

  return (
    <div className="page-wrap">
      {/* Command Center Welcome Header */}
      <header className="cc-header">
        <div className="cc-welcome">
          <h1>
            Welcome back, <span>{name}</span>!
          </h1>
          <p>Let&apos;s move you closer to your dream career.</p>
        </div>
        <div className="cc-header-right">
          {gamification && (
            <div className="cc-streak-badge" title="Active workspace streak">
              <Flame size={15} color="#fb923c" />
              <span className="xp-tabular">Day {gamification.streakDays} Streak</span>
            </div>
          )}
          <Link href="/career" className="button button-secondary" style={{ height: 38, fontSize: 13 }}>
            <Sparkles size={14} color="var(--violet)" /> Ask Nova AI
          </Link>
        </div>
      </header>

      {/* Row 1: Honest Career Score Donut Card + Next Mission Rocket Card */}
      <section className="cc-top-grid" aria-label="Career Score and Next Mission">
        {/* Career Score Card (Strict real workspace data only) */}
        <article className="cc-card cc-score-card">
          <div className="cc-score-main">
            <div>
              <div className="cc-score-kicker">{t("dash.careerScore")}</div>
              {hasScoreData ? (
                <>
                  <div className="cc-score-big">
                    {overallScore}
                    <span>/100</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    <span className="hl-score-delta" style={{ marginTop: 0 }}>
                      <TrendingUp size={12} /> {position?.stageLabel || "Workspace Progress"}
                    </span>
                    <button
                      type="button"
                      className="show-more-btn"
                      style={{ minHeight: 26, padding: "0 9px", fontSize: 11.5 }}
                      onClick={() => setShowBreakdown((v) => !v)}
                      aria-expanded={showBreakdown}
                    >
                      {showBreakdown ? "Hide breakdown" : "What contributes?"}
                      {showBreakdown ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="cc-score-big" style={{ fontSize: 28, letterSpacing: "-0.8px" }}>
                    No data yet
                  </div>
                  <p className="cc-score-empty-note" style={{ marginTop: 8, marginBottom: 8 }}>
                    Add your skills, analyze a resume, or save a target job to calculate your real workspace score.
                  </p>
                  <Link
                    href="/onboarding"
                    className="button button-primary"
                    style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
                  >
                    Set up profile <ArrowRight size={13} />
                  </Link>
                </>
              )}
            </div>

            <div
              className={`cc-score-ring-lg ${hasScoreData ? "" : "empty"}`}
              style={{ "--pct": `${Math.max(0, Math.min(overallScore, 100))}%` } as React.CSSProperties}
              role="img"
              aria-label={hasScoreData ? `Career Score ${overallScore} out of 100` : "Career Score empty — no data yet"}
            >
              <span>{hasScoreData ? `${overallScore}%` : "—"}</span>
            </div>
          </div>

          {hasScoreData && showBreakdown && scoreBreakdown.length > 0 && (
            <div className="cc-breakdown-grid" aria-label="Career Score contributors">
              {scoreBreakdown.map((item) => {
                const pct = Math.round((item.points / Math.max(1, item.maxPoints)) * 100);
                return (
                  <div className="cc-breakdown-item" key={item.key}>
                    <div className="cc-breakdown-row">
                      <span>{item.label}</span>
                      <b>
                        {item.points}/{item.maxPoints}
                      </b>
                    </div>
                    <div className="cc-breakdown-bar">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                    <small style={{ fontSize: 11, color: "var(--muted)" }}>{item.detail}</small>
                  </div>
                );
              })}
            </div>
          )}

          <p className="cc-score-disclaimer">
            <Info size={12} style={{ verticalAlign: "-2px", marginRight: 4 }} />
            Progress metric calculated solely from your CareerNova workspace activity — not a prediction of employment outcomes.
          </p>
        </article>

        {/* Next Mission Card with Rocket Illustration */}
        <article className="cc-card cc-mission-card">
          <div className="cc-mission-copy">
            <div>
              <div className="cc-score-kicker" style={{ color: "var(--violet)" }}>
                Next Mission
              </div>
              <h2>{primaryActionTitle}</h2>
            </div>

            <div className="cc-mission-meta">
              <span>
                <Clock3 size={14} color="var(--blue)" /> {timeNeededLine}
              </span>
              <span style={{ color: "var(--emerald)" }}>
                <TrendingUp size={14} /> {impactLine}
              </span>
            </div>

            {gamification && (
              <div className="cc-mission-progress">
                <div className="cc-mission-track" role="progressbar" aria-valuenow={gamification.levelProgressPct} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${gamification.levelProgressPct}%` }} />
                </div>
                <small style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>
                  Level {gamification.level} progress · {gamification.xp} / {gamification.nextLevelXp} XP
                </small>
              </div>
            )}

            <div className="ai-action-row" style={{ marginTop: 2 }}>
              <Link
                className="button button-primary"
                href={brief?.href || `/learning?q=${encodeURIComponent(topSkill)}`}
                style={{ minHeight: 40, padding: "0 18px", fontSize: 13.5 }}
              >
                <Play size={14} fill="currentColor" /> Start Now
              </Link>
              <button
                type="button"
                className="show-more-btn"
                onClick={() => setShowMoreBrief((v) => !v)}
                aria-expanded={showMoreBrief}
              >
                {showMoreBrief ? "Show Less" : "Why this?"}
                {showMoreBrief ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>

            {showMoreBrief && (
              <div className="ai-expanded-box">
                <div className="ai-expanded-meta">
                  <span>{whyLine}</span>
                </div>
                {analysisSteps.length > 0 && (
                  <ul className="mentor-steps-list">
                    {analysisSteps.slice(0, 4).map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <img
            src={nextMissionRocketImg.src}
            alt="Launching rocket representing your next career mission"
            className="cc-rocket-art"
            referrerPolicy="no-referrer"
          />
        </article>
      </section>

      {/* Row 2: Floating-Island 5-Level Career Roadmap */}
      {gamification && (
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
          onGamificationUpdate={(next) => {
            setBrief((prev) => (prev ? { ...prev, gamification: next } : prev));
            setD((prev) =>
              prev && prev.mentorSynthesis
                ? { ...prev, mentorSynthesis: { ...prev.mentorSynthesis, gamification: next } }
                : prev,
            );
          }}
        />
      )}

      {/* Row 3: Recommended Courses (with Video), Recommended Jobs, Learning Progress */}
      <section className="cc-triple-grid" aria-label="Recommended Courses, Jobs, and Learning Progress">
        {/* Recommended Courses */}
        <article className="cc-card" style={{ display: "grid", gap: 12 }}>
          <div className="panel-heading">
            <div>
              <h2>Recommended for You</h2>
              <p>Video course &amp; hands-on project</p>
            </div>
            <Link className="quiet-link" href="/learning">
              All courses <ArrowRight size={13} />
            </Link>
          </div>

          {primaryBundle ? (
            <>
              <CourseThumbnailVideo
                title={primaryBundle.bestCourse.title}
                videoTitle={primaryBundle.bestVideo.title}
                videoUrl={primaryBundle.bestVideo.url}
                duration={primaryBundle.bestVideo.duration}
                difficulty={primaryBundle.bestVideo.difficulty}
                provider={primaryBundle.bestVideo.provider}
                path={primaryBundle.bestVideo.path}
                thumbnailKey={primaryBundle.bestVideo.thumbnailKey}
                playing={playingTopVideo}
                onTogglePlay={setPlayingTopVideo}
                compact
              />
              <div style={{ display: "grid", gap: 6 }}>
                <b style={{ font: "800 15px Manrope,sans-serif", color: "var(--ink)" }}>
                  {primaryBundle.bestCourse.title}
                </b>
                <div className="visual-meta-line">
                  <span>{primaryBundle.bestCourse.provider}</span>
                  <span aria-hidden="true">·</span>
                  <span>{primaryBundle.bestCourse.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{primaryBundle.estimatedTime.split("·")[0]?.trim()}</span>
                </div>
                <div className="visual-project-chip">
                  <FolderGit2 size={14} color="var(--violet)" />
                  <span>
                    <strong>Project:</strong> {primaryBundle.bestProject}
                  </span>
                </div>
                <div className="ai-action-row" style={{ marginTop: 4 }}>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => setPlayingTopVideo((v) => !v)}
                    style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
                  >
                    <Play size={13} fill="currentColor" /> {playingTopVideo ? "Close Player" : "Watch Now"}
                  </button>
                  <Link href={primaryBundle.href} className="quiet-link" style={{ fontSize: 12.5 }}>
                    Open track <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <p className="cc-score-empty-note">Set a target role in Profile to unlock matched video courses.</p>
          )}
        </article>

        {/* Recommended Jobs */}
        <article className="cc-card" style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div className="panel-heading">
            <div>
              <h2>Recommended Jobs</h2>
              <p>{savedJobs.length ? `${savedJobs.length} tracked in your pipeline` : "Matched to your skills"}</p>
            </div>
            <Link className="quiet-link" href="/applications?discover=1">
              Explore <ArrowRight size={13} />
            </Link>
          </div>

          {recommendedJobsList.length > 0 ? (
            <div style={{ display: "grid", gap: 8 }}>
              {recommendedJobsList.map((job) => (
                <Link href={job.href} key={job.id} className="cc-job-row">
                  <div style={{ minWidth: 0 }}>
                    <b>{job.title}</b>
                    <small>
                      {job.company} · {job.location}
                    </small>
                  </div>
                  <span className="cc-job-match">{job.statusLabel}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="cc-score-empty-note">
              No saved jobs yet. Paste a job URL below or discover roles matching your skills.
            </div>
          )}

          <form className="command-import-form" onSubmit={(e) => void quickImportRole(e)} style={{ marginTop: 2 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--ink)" }}>
              <Link2 size={14} color="var(--blue)" /> {t("dash.quickImportTitle")}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="url"
                value={quickUrl}
                onChange={(e) => setQuickUrl(e.target.value)}
                placeholder="https://company.com/careers/role"
                aria-label="Paste a job URL to import"
              />
              <button
                type="submit"
                className="button button-primary"
                disabled={importing || !quickUrl.trim()}
                style={{ minHeight: 38, padding: "0 14px", fontSize: 12.5 }}
              >
                {importing ? <LoaderCircle className="spin" size={14} /> : t("dash.importBtn")}
              </button>
            </div>
            {importError && (
              <small role="alert" style={{ color: "var(--rose)", fontSize: 12 }}>
                {importError}
              </small>
            )}
          </form>
        </article>

        {/* Learning Progress */}
        <article className="cc-card" style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div className="panel-heading">
            <div>
              <h2>Learning Progress</h2>
              <p>Real completed activity</p>
            </div>
            <BookOpen size={16} color="var(--violet)" />
          </div>

          <div style={{ display: "grid", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, color: "var(--ink)" }}>
              <span>Completed lessons</span>
              <span className="xp-tabular">{completedLearning.length}</span>
            </div>
            <div className="cc-mission-track" style={{ maxWidth: "100%" }}>
              <i style={{ width: `${Math.min(100, completedLearning.length * 20)}%` }} />
            </div>
            <small style={{ fontSize: 12, color: "var(--muted)" }}>
              {d.interviewSummary?.sessions
                ? `${d.interviewSummary.sessions} interview practice round${d.interviewSummary.sessions === 1 ? "" : "s"} logged`
                : "No interview rounds logged yet"}
            </small>
          </div>

          {completedLearning.length > 0 ? (
            <div className="cc-progress-list">
              {completedLearning.slice(0, 3).map((item) => (
                <div className="cc-progress-item" key={item.id}>
                  <CheckCircle2 size={14} color="var(--emerald)" />
                  <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.title}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="cc-score-empty-note">
              Complete your first video lesson to start tracking real learning progress here.
            </div>
          )}

          <Link href="/learning" className="button button-secondary" style={{ minHeight: 38, fontSize: 12.5 }}>
            <BriefcaseBusiness size={14} color="var(--blue)" /> Go to Learning Hub
          </Link>
        </article>
      </section>

      {/* Row 4: Interactive Visual Skill Tree */}
      {skillTree && (
        <VisualSkillTree
          targetRole={skillTree.targetRole}
          unlockedCount={skillTree.unlockedCount}
          totalCount={skillTree.totalCount}
          nodes={skillTree.nodes}
        />
      )}

      {/* Optional Expanded Nova Action Breakdown */}
      {recommendations.length > 0 && (
        <div className="show-more-section">
          <button
            type="button"
            className="show-more-wide-btn"
            onClick={() => setShowAllActions((v) => !v)}
            aria-expanded={showAllActions}
          >
            <Sparkles size={14} />
            {showAllActions ? "Hide Nova action breakdown" : `Show more Nova actions (${recommendations.length})`}
            {showAllActions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {showAllActions && (
            <div className="mentor-rec-grid" style={{ marginTop: 12 }}>
              {recommendations.map((rec) => (
                <article className="mentor-rec-card" key={rec.id}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span className="mentor-rec-cat">{rec.category}</span>
                    <span style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 600 }}>{rec.timeRequired}</span>
                  </div>
                  <h3>{rec.title}</h3>
                  <div className="mentor-rec-meta">
                    <span>
                      <strong>Next Action:</strong> {rec.nextAction}
                    </span>
                    <span>
                      <strong>Why it matters:</strong> {rec.why}
                    </span>
                    <span>
                      <strong>Hiring impact:</strong> {rec.hiringImpact}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                    <Link className="button button-primary" href={rec.href} style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}>
                      Start <ArrowRight size={12} />
                    </Link>
                    {completedLearning.some((c) => c.title.includes(rec.title)) && (
                      <span style={{ fontSize: 12, color: "var(--emerald)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <CheckCircle2 size={13} /> Done
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
