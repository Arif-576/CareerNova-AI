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
  ChevronRight,
  ChevronUp,
  FolderGit2,
  Link2,
  LoaderCircle,
  Map,
  Mic2,
  Sparkles,
} from "lucide-react";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { useLanguage } from "@/components/language-provider";
import { NovaAvatar } from "@/components/nova-avatar";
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
        <header className="topbar" />
        <p className="form-error">We could not load your dashboard. Please try again.</p>
        <button className="button button-primary" onClick={() => location.reload()} style={{ minHeight: 40, padding: "0 16px", marginTop: 10 }}>
          Try again
        </button>
      </div>
    );
  }

  if (!d) {
    return (
      <div className="page-wrap">
        <header className="topbar" />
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
  const careerScoreMetric = d.metrics[0];
  const interviewMetric = d.metrics[3];
  const savedJobs = d.savedJobs || [];
  const completedLearning = d.completedLearning || [];
  const synthesis = d.mentorSynthesis;
  const position = brief?.position || synthesis?.position;
  const topSkill = brief?.topSkill || synthesis?.topSkill || "TypeScript";
  const topCourse = brief?.topCourse || synthesis?.topCourse;
  const topJob = brief?.topJob || synthesis?.topJob;
  const analysisSteps = brief?.analysisSteps || synthesis?.analysisSteps || [];
  const recommendations = brief?.recommendations || synthesis?.recommendations || [];
  const gamification = brief?.gamification || synthesis?.gamification;
  const skillTree = brief?.skillTree || synthesis?.skillTree;
  const overallScore = position?.careerScore ?? careerScoreMetric?.score ?? 0;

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
          hiringImpact: `+18% match across ${position?.targetRole || "target"} openings`,
          href: `/learning?q=${encodeURIComponent(topSkill)}`,
        }
      : null);

  const primaryActionTitle =
    topCourse ? `Unlock ${topSkill}: ${topCourse.title}` : brief?.nextAction || `Unlock ${topSkill}`;
  const timeNeededLine = topCourse?.duration.split("·")[0]?.trim() || brief?.timeRequired || "4 hrs · Week 1";
  const impactLine =
    primaryBundle?.hiringImpact ||
    `Raises match score toward 85%+ for ${topJob?.title || position?.targetRole || "target roles"}`;
  const whyLine =
    recommendations[0]?.why || `Closes your #1 gap (${topSkill}) for ${position?.targetRole || "your target role"}.`;

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <ChevronRight size={13} /> {t("nav.overview").toUpperCase()}
        </div>
        <div className="top-actions">
          <Link className="icon-button" href="/profile" aria-label="Profile settings">
            ◌
          </Link>
          <div className="top-avatar">{name[0]?.toUpperCase()}</div>
        </div>
      </header>

      {/* 1. 3-Second Visual Hero: 🎯 Next Mission / ⏱ Time Needed / 📈 Hiring Impact / ▶ Start Now */}
      <section className="command-hero" aria-label="AI Career Command Center">
        <div className="command-hero-grid">
          <div>
            <div className="command-mentor-row">
              <NovaAvatar size={46} alt="Nova AI Career Mentor" />
              <div>
                <div className="eyebrow">
                  <Sparkles size={12} /> {t("dash.welcomeBack").toUpperCase()}, {name.toUpperCase()}
                </div>
                <h1>{position?.targetRole || "Your AI Career Game"}</h1>
              </div>
            </div>

            <div className="command-brief-box">
              <div className="ai-compact-lines">
                <p>
                  <strong>🎯 Next Mission:</strong> {primaryActionTitle}
                </p>
                <p>
                  <strong>⏱ Time Needed:</strong> {timeNeededLine}
                </p>
                <p>
                  <strong>📈 Hiring Impact:</strong> {impactLine}
                </p>
              </div>

              <div className="ai-action-row">
                <Link
                  className="button button-primary"
                  href={brief?.href || `/learning?q=${encodeURIComponent(topSkill)}`}
                  style={{ minHeight: 40, padding: "0 16px", fontSize: 13 }}
                >
                  ▶ Start Now
                </Link>
                <button
                  type="button"
                  className="show-more-btn"
                  onClick={() => setShowMoreBrief((v) => !v)}
                  aria-expanded={showMoreBrief}
                >
                  {showMoreBrief ? (
                    <>
                      Show Less <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      Show More <ChevronDown size={14} />
                    </>
                  )}
                </button>
              </div>

              {showMoreBrief && (
                <div className="ai-expanded-box">
                  <div className="ai-expanded-meta">
                    <span>Why: {whyLine}</span>
                  </div>
                  {(brief?.confidenceLevel || synthesis?.confidenceLevel) && (
                    <div className="ai-expanded-meta">
                      <span>Confidence: {brief?.confidenceLevel || synthesis?.confidenceLevel}</span>
                    </div>
                  )}
                  {analysisSteps.length > 0 && (
                    <ul className="mentor-steps-list">
                      {analysisSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="command-side-stack">
            <div className="command-score-strip">
              <div>
                <span className="eyebrow-sm" style={{ color: "var(--blue)" }}>
                  {t("dash.careerScore").toUpperCase()}
                </span>
                <b>
                  {overallScore || "—"}
                  <span style={{ fontSize: 14, fontWeight: 500, color: "var(--muted)", marginLeft: 3 }}>/100</span>
                </b>
                <small>{gamification ? `Level ${gamification.level} · ${gamification.xp} XP` : position?.stageLabel}</small>
              </div>
              <div
                className="metric-ring rainbow"
                style={{ width: 66, height: 66, "--progress": `${Math.max(4, Math.min(overallScore, 100))}%` } as React.CSSProperties}
              >
                <span style={{ fontSize: 13 }}>{overallScore ? `${overallScore}%` : "·"}</span>
              </div>
            </div>

            <form className="command-import-form" onSubmit={(e) => void quickImportRole(e)}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--ink)" }}>
                <Link2 size={14} color="var(--blue)" /> {t("dash.quickImportTitle")}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  type="url"
                  value={quickUrl}
                  onChange={(e) => setQuickUrl(e.target.value)}
                  placeholder="https://company.com/careers/role"
                  aria-label="Paste a job URL to import straight into your tracker"
                />
                <button
                  type="submit"
                  className="button button-primary"
                  disabled={importing || !quickUrl.trim()}
                  style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
                >
                  {importing ? (
                    <>
                      <LoaderCircle className="spin" size={14} /> Importing…
                    </>
                  ) : (
                    <>
                      {t("dash.importBtn")} <ArrowRight size={13} />
                    </>
                  )}
                </button>
              </div>
              {importError && (
                <small role="alert" style={{ color: "var(--rose)", fontSize: 12 }}>
                  {importError}
                </small>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* 2. Career Progression Game Map: 🏠 Beginner Camp -> ⚔️ Skill Forest -> 🚀 Project Launch Pad -> 💼 Interview Arena -> 👑 Dream Job Kingdom */}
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
          badges={gamification.badges}
        />
      )}

      {/* 3. Visual Split: Auto-Bundled Top Skill Pack (Video + Course + Project + Time + Impact) + Interactive Skill Tree */}
      <div className="command-visual-grid">
        {primaryBundle && (
          <section className="panel visual-course-panel" aria-label="Auto-bundled skill recommendation">
            <div className="panel-heading">
              <div>
                <h2>Recommended For {topSkill}</h2>
                <p>Video · Course · Project · Time · Hiring Impact</p>
              </div>
              <Link className="quiet-link" href="/learning">
                All paths <ArrowRight size={13} />
              </Link>
            </div>
            <div className="visual-course-body">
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
              />

              <div className="visual-course-details">
                <h3>{primaryBundle.bestCourse.title}</h3>
                <div className="visual-meta-line">
                  <span>{primaryBundle.bestCourse.provider}</span>
                  <span aria-hidden="true">·</span>
                  <span>⏱ {primaryBundle.estimatedTime.split("·")[0]?.trim()}</span>
                  <span aria-hidden="true">·</span>
                  <span>{primaryBundle.bestCourse.difficulty}</span>
                </div>
                <div className="visual-project-chip">
                  <FolderGit2 size={14} color="var(--purple)" />
                  <span>
                    <strong>Project:</strong> {primaryBundle.bestProject}
                  </span>
                </div>
                <div className="visual-meta-line" style={{ color: "var(--emerald)" }}>
                  <span>📈 {primaryBundle.hiringImpact}</span>
                </div>
                <div className="ai-action-row" style={{ marginTop: 4 }}>
                  <button
                    type="button"
                    className="button button-primary"
                    onClick={() => setPlayingTopVideo((v) => !v)}
                    style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
                  >
                    {playingTopVideo ? "Close Player" : "▶ Play Video"}
                  </button>
                  <Link className="quiet-link" href={primaryBundle.href}>
                    Claim +100 XP <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {skillTree && (
          <VisualSkillTree
            targetRole={skillTree.targetRole}
            unlockedCount={skillTree.unlockedCount}
            totalCount={skillTree.totalCount}
            nodes={skillTree.nodes}
          />
        )}
      </div>

      {/* 4. Compact 4-Card Workspace Pulse */}
      <div
        className="dash-grid"
        style={{
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          marginTop: 14,
        }}
      >
        <Link href="/applications?discover=1" className="panel panel-interactive pulse-card">
          <div className="pulse-top">
            <span>{t("dash.savedJobs")}</span>
            <BriefcaseBusiness size={16} color="var(--blue)" />
          </div>
          <b>{savedJobs.length || (topJob ? `${topJob.matchScore}% Top Match` : "Explore Jobs")}</b>
          <small>{savedJobs[0] ? `${savedJobs[0].role_title} · ${savedJobs[0].company}` : topJob ? `${topJob.title} · ${topJob.company}` : "Save roles & run fit check"}</small>
        </Link>

        <Link href="/career?tab=roadmap" className="panel panel-interactive pulse-card">
          <div className="pulse-top">
            <span>{t("dash.roadmapProgress")}</span>
            <Map size={16} color="var(--emerald)" />
          </div>
          <b>{gamification ? `Level ${gamification.level} / 5` : d.roadmapProgress?.horizon || "90 Days"}</b>
          <small>{d.roadmapProgress ? `${d.roadmapProgress.milestoneCount} milestones active` : "Interactive career journey map"}</small>
        </Link>

        <Link href="/interview" className="panel panel-interactive pulse-card">
          <div className="pulse-top">
            <span>{t("dash.interviewReadiness")}</span>
            <Mic2 size={16} color="var(--amber)" />
          </div>
          <b>{interviewMetric?.score != null ? `${interviewMetric.score}/100` : "Practice"}</b>
          <small>{d.interviewSummary?.sessions ? `${d.interviewSummary.sessions} rounds scored` : "Timed voice + STAR scoring"}</small>
        </Link>

        <Link href="/learning" className="panel panel-interactive pulse-card">
          <div className="pulse-top">
            <span>{t("dash.completedLearning")}</span>
            <BookOpen size={16} color="var(--purple)" />
          </div>
          <b>{completedLearning.length ? `${completedLearning.length} Completed` : "+100 XP Ready"}</b>
          <small>{completedLearning[0] ? completedLearning[0].title : "Watch lesson & earn badge"}</small>
        </Link>
      </div>

      {/* 5. Optional Expanded Action Cards ("Show More") */}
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
