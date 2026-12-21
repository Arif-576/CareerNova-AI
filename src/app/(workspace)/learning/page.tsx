"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  ExternalLink,
  FolderGit2,
  Play,
  Search,
  Sparkles,
} from "lucide-react";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { useLanguage } from "@/components/language-provider";
import { LEARNING_CATALOG, type LearningResource } from "@/lib/learning-catalog";

type RankedResource = LearningResource & {
  relevanceScore?: number;
  matchReason?: string;
};

const paths = ["All paths", "Design", "Data", "Software", "Product", "Entrepreneurship", "Career skills"];

export default function Learning() {
  const { t } = useLanguage();
  const [resources, setResources] = useState<RankedResource[]>(LEARNING_CATALOG);
  const [gapCount, setGapCount] = useState(0);
  const [dreamCareer, setDreamCareer] = useState("");
  const [recentCompleted, setRecentCompleted] = useState<{ id: string; title: string; created_at?: string }[]>([]);
  const [path, setPath] = useState("All paths");
  const [type, setType] = useState("All formats");
  const [query, setQuery] = useState("");
  const [showCatalog, setShowCatalog] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const q = new URLSearchParams(window.location.search).get("q");
      if (q) {
        setQuery(q);
        setShowCatalog(true);
      }
    }

    let cancelled = false;
    fetch("/api/learning/recommendations")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.resources) return;
        setResources(d.resources);
        setGapCount(Number(d.gapCount || 0));
        setDreamCareer(String(d.dreamCareer || ""));
        if (Array.isArray(d.recentCompleted)) setRecentCompleted(d.recentCompleted);
      })
      .catch(() => {
        // Keep static catalog fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const topRecommended = useMemo(() => resources.slice(0, 3), [resources]);

  const filtered = useMemo(
    () =>
      resources.filter(
        (r) =>
          (path === "All paths" || r.path === path) &&
          (type === "All formats" || r.type === type) &&
          `${r.title} ${r.path} ${r.provider} ${r.learningOutcome} ${r.recommendedProject} ${r.matchReason || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [resources, path, type, query],
  );

  async function logCompleted(r: RankedResource) {
    setSavingId(r.id);
    setNotice("");
    try {
      const res = await fetch("/api/career-os", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "memory.create",
          category: "achievement",
          title: `Completed ${r.title}`,
          detail: `Completed ${r.provider} course (${r.duration}, ${r.difficulty}). Outcome: ${r.learningOutcome} Project shipped: ${r.recommendedProject}`,
          evidence: r.url,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not save completion.");
      setSavedIds((prev) => ({ ...prev, [r.id]: true }));
      setRecentCompleted((prev) => [{ id: d.result?.id || r.id, title: `Completed ${r.title}` }, ...prev].slice(0, 5));
      setNotice(`+100 XP earned · Saved "${r.title}" to Career Memory.`);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not log completion.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          CAREERNOVA <span>›</span> {t("nav.learning").toUpperCase()}
        </div>
      </header>

      <section className="tool-intro library-intro">
        <div className="tool-icon">
          <BookOpen size={20} />
        </div>
        <div className="eyebrow">{t("nav.learning").toUpperCase()}</div>
        <h1>{t("learn.title")}</h1>
        <p>
          {gapCount > 0
            ? `Auto-picked for ${gapCount} skill gap${gapCount === 1 ? "" : "s"}${dreamCareer ? ` (${dreamCareer})` : ""} · Video, Course, Project, Time & Impact included.`
            : "Auto-picked video lessons, courses, and projects — no manual search needed."}
        </p>
      </section>

      {notice && (
        <div className="job-notice" role="status" style={{ marginTop: 10 }}>
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {/* Auto-Curated Top 3 Courses — Visual Video Cards First */}
      <section aria-label="Recommended For You Now" style={{ marginTop: 14 }}>
        <div className="panel-heading" style={{ marginBottom: 12 }}>
          <div>
            <h2>Recommended For You Now</h2>
            <p>Best video · Best course · Best project · Estimated time · Hiring impact</p>
          </div>
          {recentCompleted.length > 0 && (
            <span className="xp-tabular" style={{ fontSize: 12.5, fontWeight: 700, color: "var(--emerald)" }}>
              {recentCompleted.length} completed · +{recentCompleted.length * 100} XP
            </span>
          )}
        </div>

        <div className="recommended-video-grid">
          {topRecommended.map((r, idx) => {
            const isSaved = Boolean(savedIds[r.id]);
            const isPlaying = playingId === r.id;
            return (
              <article className="panel visual-rec-card" key={r.id}>
                <CourseThumbnailVideo
                  title={r.title}
                  videoTitle={r.videoTitle}
                  videoUrl={r.videoUrl}
                  duration={r.duration}
                  difficulty={r.difficulty}
                  provider={r.provider}
                  path={r.path}
                  thumbnailKey={r.thumbnailKey}
                  playing={isPlaying}
                  onTogglePlay={(next) => setPlayingId(next ? r.id : null)}
                />
                <div className="visual-rec-body">
                  <div className="visual-rec-kicker">
                    <span className={`resource-type ${r.tone}`}>
                      {idx === 0 ? "#1 PRIORITY" : r.path.toUpperCase()}
                    </span>
                    <span>{r.provider}</span>
                  </div>
                  <h3>{r.title}</h3>
                  <div className="visual-meta-line">
                    <span>
                      <Clock3 size={12} /> {r.duration.split("·")[0]?.trim()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{r.difficulty}</span>
                  </div>
                  <div className="visual-project-chip">
                    <FolderGit2 size={13} color="var(--purple)" />
                    <span>
                      <strong>Project:</strong> {r.recommendedProject}
                    </span>
                  </div>
                  <div className="visual-meta-line" style={{ color: "var(--emerald)", fontSize: 11.5 }}>
                    <span>📈 {r.expectedHiringImpact}</span>
                  </div>
                  <div className="ai-action-row" style={{ marginTop: 6 }}>
                    <button
                      type="button"
                      className="button button-primary"
                      onClick={() => setPlayingId(isPlaying ? null : r.id)}
                      style={{ minHeight: 36, padding: "0 12px", fontSize: 12.5 }}
                    >
                      <Play size={13} fill="currentColor" /> {isPlaying ? "Close" : "Play Video"}
                    </button>
                    <button
                      type="button"
                      className="sim-timer-btn"
                      disabled={savingId === r.id || isSaved}
                      onClick={() => void logCompleted(r)}
                      style={isSaved ? { color: "var(--success-text)", borderColor: "var(--success-border)", background: "var(--success-bg)" } : undefined}
                    >
                      <CheckCircle2 size={13} />
                      {isSaved ? "+100 XP Saved" : savingId === r.id ? "Saving…" : "Log +100 XP"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Collapsible Full Catalog Search & Filters */}
      <div className="show-more-section" style={{ marginTop: 18 }}>
        <button
          type="button"
          className="show-more-wide-btn"
          onClick={() => setShowCatalog((v) => !v)}
          aria-expanded={showCatalog}
        >
          <Search size={14} />
          {showCatalog ? "Hide full course catalog" : `Browse full catalog (${resources.length} tracks)`}
          {showCatalog ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {showCatalog && (
          <div style={{ marginTop: 14 }}>
            <div className="library-controls">
              <label className="library-search">
                <Search size={14} />
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search courses, skills, or projects…" />
              </label>
              <select aria-label="Filter by resource format" value={type} onChange={(e) => setType(e.target.value)}>
                {["All formats", "Course", "Certificate", "Project", "Video"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>

            <div className="library-filters">
              {paths.map((p) => (
                <button className={path === p ? "filter-active" : ""} onClick={() => setPath(p)} key={p}>
                  {p === "All paths" ? t("learn.allPaths") : p}
                </button>
              ))}
            </div>

            <p className="resource-count">
              {filtered.length} {filtered.length === 1 ? "course & project track" : "course & project tracks"}
            </p>

            <div className="resource-grid">
              {filtered.map((r) => {
                const isSaved = Boolean(savedIds[r.id]);
                const isPlaying = playingId === `cat-${r.id}`;
                return (
                  <article className="resource-card" key={r.id}>
                    <CourseThumbnailVideo
                      title={r.title}
                      videoTitle={r.videoTitle}
                      videoUrl={r.videoUrl}
                      duration={r.duration}
                      difficulty={r.difficulty}
                      provider={r.provider}
                      path={r.path}
                      thumbnailKey={r.thumbnailKey}
                      playing={isPlaying}
                      onTogglePlay={(next) => setPlayingId(next ? `cat-${r.id}` : null)}
                      compact
                    />
                    <div className={`resource-type ${r.tone}`} style={{ marginTop: 12 }}>
                      {r.path.toUpperCase()} · {r.provider.toUpperCase()}
                    </div>
                    {r.matchReason && (
                      <div className="course-match-note">
                        <Sparkles size={12} /> {r.matchReason}
                      </div>
                    )}
                    <h2 style={{ marginTop: 6 }}>{r.title}</h2>
                    <div className="visual-meta-line" style={{ marginBottom: 6 }}>
                      <span>
                        <Clock3 size={12} /> {r.duration}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{r.difficulty}</span>
                    </div>
                    <div className="course-card-project">
                      <strong>Project:</strong> {r.recommendedProject}
                    </div>
                    <div className="course-actions-row" style={{ marginTop: 12 }}>
                      <button
                        type="button"
                        className="course-video-link"
                        style={{ cursor: "pointer" }}
                        onClick={() => setPlayingId(isPlaying ? null : `cat-${r.id}`)}
                      >
                        <Play size={13} fill="currentColor" /> {isPlaying ? "Close video" : "Play video"}
                      </button>
                      <a className="course-ext-link" href={r.url} target="_blank" rel="noreferrer">
                        Course <ExternalLink size={12} />
                      </a>
                      <button
                        type="button"
                        className="plain-close"
                        disabled={savingId === r.id || isSaved}
                        onClick={() => void logCompleted(r)}
                        style={isSaved ? { color: "var(--success-text)", borderColor: "var(--success-border)", background: "var(--success-bg)" } : undefined}
                      >
                        <CheckCircle2 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {isSaved ? "+100 XP" : savingId === r.id ? "Saving…" : "Log XP"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {!filtered.length && (
              <div className="empty-panel">
                <b>No courses match those filters.</b>
                <p>Try another path, format, or clear your search query.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="library-note">
        <Sparkles size={16} />
        <div>
          <b>Turn this lesson into a Level Up milestone</b>
          <p>Open the 🏠 Beginner Village → 👑 Kingdom Journey Map for weekly XP quests.</p>
        </div>
        <Link href="/career?tab=roadmap">
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
