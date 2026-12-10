"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  Check,
  Columns3,
  ExternalLink,
  Globe,
  Link2,
  List,
  LoaderCircle,
  Mic,
  MicOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import type { JobMatchResult } from "@/lib/job-matcher";

const stages = ["researching", "ready", "applied", "interview", "offer", "rejected", "withdrawn"] as const;
const boardStages = ["researching", "ready", "applied", "interview", "offer"] as const;
type Stage = (typeof stages)[number];

type Application = {
  id: string;
  company: string;
  role_title: string;
  job_url: string;
  location: string;
  status: Stage;
  job_description: string;
  notes: string;
  next_action: string;
  follow_up_date: string | null;
  fit_report: any;
  copilot_drafts: any;
  updated_at: string;
  score: number | null;
  components?: { fit: number | null; readiness: number; momentum: number; nextAction: number };
};

const label: Record<Stage, string> = {
  researching: "Researching",
  ready: "Ready to apply",
  applied: "Applied",
  interview: "Interviewing",
  offer: "Offer",
  rejected: "Closed",
  withdrawn: "Withdrawn",
};

export function ApplicationTracker() {
  const { t, speechLocale } = useLanguage();
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stage, setStage] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"priority" | "updated" | "followup">("priority");
  const [viewMode, setViewMode] = useState<"list" | "board" | "discover">("list");
  const [remoteOnly, setRemoteOnly] = useState(true);
  const [discoverJobs, setDiscoverJobs] = useState<JobMatchResult[]>([]);
  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [savingJobId, setSavingJobId] = useState<string | null>(null);
  const [savedJobKeys, setSavedJobKeys] = useState<Record<string, boolean>>({});
  const [voiceListening, setVoiceListening] = useState(false);
  const recRef = useRef<any>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fitBusy, setFitBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [focusedId, setFocusedId] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [form, setForm] = useState({
    company: "",
    role_title: "",
    job_url: "",
    location: "",
    status: "researching" as Stage,
    job_description: "",
    notes: "",
    next_action: "",
    follow_up_date: "",
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/applications");
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not load your roles.");
      setItems(d.applications || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not load your roles. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const searchJobs = useCallback(async (queryText: string, remoteFlag: boolean) => {
    setDiscoverLoading(true);
    try {
      const params = new URLSearchParams();
      if (queryText.trim()) params.set("q", queryText.trim());
      if (remoteFlag) params.set("remote", "1");
      const r = await fetch(`/api/jobs/search?${params.toString()}`);
      const d = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(d.jobs)) setDiscoverJobs(d.jobs);
    } catch {
      // Fail gracefully
    } finally {
      setDiscoverLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, [refresh]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFocusedId(params.get("focus") || "");
    if (params.get("add") === "1") setOpen(true);
    const qParam = params.get("q") || "";
    const remParam = params.get("remote") === "1";
    const discoverParam = params.get("discover") === "1";
    if (qParam) setSearch(qParam);
    if (params.has("remote")) setRemoteOnly(remParam);
    if (discoverParam) {
      setViewMode("discover");
      void searchJobs(qParam, params.has("remote") ? remParam : true);
    }
  }, [searchJobs]);

  useEffect(() => {
    if (viewMode === "discover" && !discoverJobs.length && !discoverLoading) {
      void searchJobs(search, remoteOnly);
    }
  }, [viewMode, discoverJobs.length, discoverLoading, search, remoteOnly, searchJobs]);

  function toggleVoiceJobSearch() {
    if (typeof window === "undefined") return;
    if (voiceListening) {
      try {
        recRef.current?.stop();
      } catch {}
      setVoiceListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const rec = new SR();
    rec.lang = speechLocale;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const spoken = (event.results?.[0]?.[0]?.transcript || "").trim();
      if (spoken) {
        setSearch(spoken);
        if (viewMode === "discover") void searchJobs(spoken, remoteOnly);
      }
    };
    rec.onerror = () => setVoiceListening(false);
    rec.onend = () => setVoiceListening(false);
    recRef.current = rec;
    rec.start();
    setVoiceListening(true);
  }

  async function saveDiscoveredJob(job: JobMatchResult) {
    setSavingJobId(job.id);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: job.company,
          role_title: job.title,
          location: job.location,
          job_url: job.url,
          job_description: `${job.description}\n\nRequired skills: ${job.tags.join(", ")}`,
          status: "researching",
          next_action: job.missingSkills.length ? `Close gap: ${job.missingSkills[0]}` : "Tailor resume & apply",
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not save job.");
      setItems((current) => [d.application, ...current]);
      setSavedJobKeys((prev) => ({ ...prev, [job.id]: true }));
      setNotice(`Saved "${job.title}" at ${job.company} to your tracked pipeline.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that job.");
    } finally {
      setSavingJobId(null);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((x) => {
      if (stage !== "all" && x.status !== stage) return false;
      if (!q) return true;
      return `${x.company} ${x.role_title} ${x.location} ${x.notes} ${x.next_action}`.toLowerCase().includes(q);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "priority") {
        const scoreDiff = (b.score ?? -1) - (a.score ?? -1);
        if (scoreDiff !== 0) return scoreDiff;
      } else if (sortBy === "followup") {
        const aDate = a.follow_up_date || "9999-12-31";
        const bDate = b.follow_up_date || "9999-12-31";
        if (aDate !== bDate) return aDate.localeCompare(bDate);
      }
      return (b.updated_at || "").localeCompare(a.updated_at || "");
    });
  }, [items, stage, search, sortBy]);

  const active = items.filter((x) => !["rejected", "withdrawn"].includes(x.status)).length;
  const interviews = items.filter((x) => x.status === "interview").length;
  const offers = items.filter((x) => x.status === "offer").length;
  const dueCount = items.filter((x) => x.follow_up_date && x.follow_up_date <= today && !["rejected", "withdrawn"].includes(x.status)).length;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          company: form.company.trim(),
          role_title: form.role_title.trim(),
          follow_up_date: form.follow_up_date || null,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not save role.");
      setItems((current) => [d.application, ...current]);
      setForm({
        company: "",
        role_title: "",
        job_url: "",
        location: "",
        status: "researching",
        job_description: "",
        notes: "",
        next_action: "",
        follow_up_date: "",
      });
      setOpen(false);
      setNotice("Role added to your search.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not add that role. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function importFromUrl() {
    const clean = importUrl.trim();
    if (!clean) return;
    setImporting(true);
    setImportError("");
    try {
      const r = await fetch("/api/applications/import-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: clean }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not import job posting from URL.");
      const imp = d.imported || {};
      setForm((prev) => ({
        ...prev,
        company: imp.company || prev.company,
        role_title: imp.role_title || prev.role_title,
        location: imp.location || prev.location,
        job_url: imp.job_url || clean,
        job_description: imp.job_description || prev.job_description,
        next_action: imp.next_action || prev.next_action,
      }));
      setNotice("Imported role details from link. Review and save below.");
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Could not read that job URL.");
    } finally {
      setImporting(false);
    }
  }

  async function patch(id: string, changes: Partial<Application>) {
    setError("");
    try {
      const r = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...changes }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not update role.");
      setItems((current) => current.map((x) => (x.id === id ? d.application : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not update that role. Please try again.");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this role and its saved role details?")) return;
    setError("");
    try {
      const r = await fetch("/api/applications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not remove role.");
      setItems((current) => current.filter((x) => x.id !== id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not remove that role. Please try again.");
    }
  }

  async function assess(id: string) {
    setFitBusy(id);
    setError("");
    try {
      const r = await fetch("/api/applications/fit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not review role.");
      setItems((current) => current.map((x) => (x.id === id ? d.application : x)));
      setNotice("Role fit and evidence saved to this application.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "We could not review this role. Please try again.");
    } finally {
      setFitBusy(null);
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> JOB SEARCH
        </div>
      </header>
      <section className="job-hero">
        <div>
          <div className="eyebrow">YOUR SEARCH, IN ONE PLACE</div>
          <h1>{t("jobs.title")}</h1>
          <p>Search remote opportunities with Match, Resume, and Skill Gap scores, or manage every active application.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="add-role-form"
        >
          <Plus size={15} /> {t("jobs.addRole")}
        </button>
      </section>

      <div className="job-metrics">
        <Metric label="Active roles" value={active} />
        <Metric label="In interview" value={interviews} />
        <Metric label="Offers" value={offers} />
        <Metric label="Follow-ups due" value={dueCount} />
      </div>

      {open && (
        <form id="add-role-form" className="job-form" onSubmit={add}>
          <div className="job-form-head">
            <div>
              <h2>Add a role you’re considering</h2>
              <p>Paste a public job link to auto-fill, or enter the role details below.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="plain-close">
              Close
            </button>
          </div>
          <div
            style={{
              background: "var(--glass-soft)",
              border: "1px solid var(--border-accent)",
              borderRadius: 10,
              padding: 12,
              marginBottom: 16,
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--blue)" }}>
              <Link2 size={14} /> Instant job URL import
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <input
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder="https://company.com/careers/product-engineer"
                aria-label="Job posting link to auto-fill"
                style={{
                  flex: "1 1 260px",
                  minWidth: 0,
                  height: 38,
                  border: "1px solid var(--input-border)",
                  borderRadius: 7,
                  padding: "0 10px",
                  fontSize: 13,
                  background: "var(--input-bg)",
                  color: "var(--ink)",
                }}
              />
              <button
                type="button"
                className="button button-secondary"
                onClick={() => void importFromUrl()}
                disabled={importing || !importUrl.trim()}
                style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
              >
                {importing ? (
                  <>
                    <LoaderCircle className="spin" size={14} /> Importing…
                  </>
                ) : (
                  <>
                    <Sparkles size={14} /> Auto-fill role
                  </>
                )}
              </button>
            </div>
            {importError && (
              <small role="alert" style={{ color: "var(--rose)", fontSize: 12 }}>
                {importError}
              </small>
            )}
          </div>
          <div className="job-form-grid">
            <Field label="Company" required value={form.company} onChange={(v) => setForm({ ...form, company: v })} placeholder="Company name" />
            <Field label="Role title" required value={form.role_title} onChange={(v) => setForm({ ...form, role_title: v })} placeholder="Product designer" />
            <Field label="Location or work style" value={form.location} onChange={(v) => setForm({ ...form, location: v })} placeholder="Remote, London…" />
            <Field label="Job posting URL" type="url" value={form.job_url} onChange={(v) => setForm({ ...form, job_url: v })} placeholder="https://…" />
            <label className="field">
              Current stage
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Stage })}>
                {stages.map((s) => (
                  <option key={s} value={s}>
                    {label[s]}
                  </option>
                ))}
              </select>
            </label>
            <Field label="Next action" value={form.next_action} onChange={(v) => setForm({ ...form, next_action: v })} placeholder="Ask an alum for context" />
            <label className="field">
              Follow-up date
              <input type="date" value={form.follow_up_date} onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })} />
            </label>
            <label className="field full-field">
              Job description <small>Used for role-specific fit evidence. Avoid including personal contact information.</small>
              <textarea
                rows={5}
                maxLength={20000}
                value={form.job_description}
                onChange={(e) => setForm({ ...form, job_description: e.target.value })}
                placeholder="Paste the role's responsibilities and requirements…"
              />
            </label>
            <label className="field full-field">
              Your notes
              <textarea
                rows={3}
                maxLength={5000}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Why this role interests you, who you know there, questions to ask…"
              />
            </label>
          </div>
          <div className="job-form-actions">
            <span>Only you can see your job search.</span>
            <button className="button button-primary" disabled={saving || !form.company.trim() || !form.role_title.trim()}>
              {saving ? (
                <>
                  <LoaderCircle className="spin" size={14} /> Saving
                </>
              ) : (
                <>
                  Save role <ArrowRight size={14} />
                </>
              )}
            </button>
          </div>
        </form>
      )}

      <section className="job-list-panel">
        <div className="job-list-heading">
          <div>
            <h2>{viewMode === "discover" ? `${t("jobs.discover")} (${discoverJobs.length})` : `Your roles (${visible.length})`}</h2>
            <p>
              {viewMode === "discover"
                ? "Live remote & curated roles scored against your skills, resume, and career goals."
                : "Role fit is based on the profile and job description you provide."}
            </p>
          </div>
          <div className="view-toggle" role="group" aria-label="Pipeline view mode">
            <button type="button" className={viewMode === "discover" ? "active" : ""} onClick={() => setViewMode("discover")}>
              <Globe size={14} /> {t("jobs.discover")}
            </button>
            <button type="button" className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")}>
              <List size={14} /> {t("jobs.pipeline")}
            </button>
            <button type="button" className={viewMode === "board" ? "active" : ""} onClick={() => setViewMode("board")}>
              <Columns3 size={14} /> {t("jobs.board")}
            </button>
          </div>
        </div>

        <div className="job-toolbar">
          <label className="job-search-box" aria-label="Search roles">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && viewMode === "discover") {
                  e.preventDefault();
                  void searchJobs(search, remoteOnly);
                }
              }}
              placeholder={t("jobs.searchPlaceholder")}
            />
          </label>
          <button
            type="button"
            className="button button-secondary"
            onClick={toggleVoiceJobSearch}
            aria-label="Voice job search"
            style={{ minHeight: 38, padding: "0 12px", color: voiceListening ? "var(--rose)" : undefined }}
          >
            {voiceListening ? <MicOff size={14} /> : <Mic size={14} />}
          </button>
          {viewMode === "discover" ? (
            <>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600, color: "var(--body)", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={remoteOnly}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setRemoteOnly(next);
                    void searchJobs(search, next);
                  }}
                />
                {t("jobs.remoteOnly")}
              </label>
              <button
                type="button"
                className="button button-primary"
                onClick={() => void searchJobs(search, remoteOnly)}
                style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}
              >
                Search
              </button>
            </>
          ) : (
            <>
              <select aria-label="Filter roles by stage" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="all">All stages</option>
                {stages.map((s) => (
                  <option key={s} value={s}>
                    {label[s]}
                  </option>
                ))}
              </select>
              <select aria-label="Sort roles" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
                <option value="priority">Sort: Priority score</option>
                <option value="updated">Sort: Recently updated</option>
                <option value="followup">Sort: Follow-up due</option>
              </select>
            </>
          )}
        </div>

        {notice && (
          <div className="job-notice" role="status">
            {notice}
            <button onClick={() => setNotice("")} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}
        {error && (
          <div className="form-error" role="alert">
            {error}
            {!items.length && (
              <button className="button" onClick={refresh}>
                Retry
              </button>
            )}
          </div>
        )}

        {viewMode === "discover" ? (
          discoverLoading ? (
            <div className="job-empty" role="status">
              <LoaderCircle className="spin" /> Searching matching roles…
            </div>
          ) : !discoverJobs.length ? (
            <div className="job-empty">
              <b>No jobs matched that query.</b>
              <p>Try clearing filters or unchecking Remote only.</p>
            </div>
          ) : (
            <div className="application-list">
              {discoverJobs.map((job) => {
                const alreadySaved =
                  Boolean(savedJobKeys[job.id]) ||
                  items.some((a) => a.company.toLowerCase() === job.company.toLowerCase() && a.role_title.toLowerCase() === job.title.toLowerCase());
                return (
                  <article className="application-card" key={job.id} style={{ padding: 16 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                      <div style={{ flex: "1 1 280px" }}>
                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>{job.title}</h3>
                        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
                          {job.company} · {job.location}
                        </p>
                      </div>
                      <div style={{ display: "flex", gap: 16, alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: 11, color: "var(--muted)", display: "block" }}>{t("jobs.matchScore")}</span>
                          <b style={{ fontSize: 16, color: "var(--emerald)" }}>{job.matchScore}%</b>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: 11, color: "var(--muted)", display: "block" }}>{t("jobs.resumeMatch")}</span>
                          <b style={{ fontSize: 16, color: "var(--blue)" }}>{job.resumeMatch}%</b>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: 11, color: "var(--muted)", display: "block" }}>{t("jobs.gapMatch")}</span>
                          <b style={{ fontSize: 16, color: "var(--ink)" }}>{job.skillGapMatch}%</b>
                        </div>
                      </div>
                    </div>
                    <p style={{ margin: "10px 0 8px", fontSize: 13, color: "var(--body)", lineHeight: 1.55 }}>{job.description}</p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", fontSize: 12, color: "var(--muted)" }}>
                      <span>
                        <strong>Skills:</strong> {job.tags.slice(0, 5).join(", ")}
                        {job.missingSkills.length > 0 && ` · Gap: ${job.missingSkills.slice(0, 2).join(", ")}`}
                      </span>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <a href={job.url} target="_blank" rel="noreferrer" className="quiet-link" style={{ fontSize: 12 }}>
                          Apply / Details <ExternalLink size={12} />
                        </a>
                        <button
                          type="button"
                          className="button button-primary"
                          style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                          disabled={alreadySaved || savingJobId === job.id}
                          onClick={() => void saveDiscoveredJob(job)}
                        >
                          {alreadySaved ? (
                            <>
                              <Check size={13} /> {t("jobs.saved")}
                            </>
                          ) : savingJobId === job.id ? (
                            "Saving…"
                          ) : (
                            <>
                              <Bookmark size={13} /> {t("jobs.saveJob")}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : loading ? (
          <div className="job-empty" role="status">
            <LoaderCircle className="spin" /> Loading your roles…
          </div>
        ) : !visible.length ? (
          <div className="job-empty">
            <div className="empty-mark">
              <BriefcaseBusiness size={18} />
            </div>
            <b>{items.length ? "No roles match your current search or stage filter." : "Your next opportunity starts with one role."}</b>
            <p>Add a role you’re considering or explore Remote Jobs to save matched opportunities in one click.</p>
            {!items.length && (
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                <button className="button button-primary" onClick={() => setViewMode("discover")}>
                  <Globe size={14} /> {t("jobs.discover")}
                </button>
                <button className="button button-secondary" onClick={() => setOpen(true)}>
                  <Plus size={14} /> Add role manually
                </button>
              </div>
            )}
          </div>
        ) : viewMode === "board" ? (
          <div className="board-grid">
            {boardStages.map((colStage) => {
              const colItems = visible.filter((a) => a.status === colStage);
              return (
                <div className="board-col" key={colStage}>
                  <div className="board-col-head">
                    {label[colStage]}
                    <span>{colItems.length}</span>
                  </div>
                  {colItems.length ? (
                    colItems.map((app) => {
                      const isDue = Boolean(app.follow_up_date && app.follow_up_date <= today);
                      return (
                        <article className="board-card" key={app.id}>
                          <b>{app.role_title}</b>
                          <small>
                            {app.company}
                            {app.score !== null ? ` · ${app.score} priority` : ""}
                          </small>
                          {app.follow_up_date && (
                            <small className={isDue ? "due-flag" : ""}>
                              {isDue ? "Follow-up due" : "Follow up"}: {app.follow_up_date}
                            </small>
                          )}
                          <select
                            aria-label={`Move ${app.role_title} stage`}
                            value={app.status}
                            onChange={(e) => void patch(app.id, { status: e.target.value as Stage })}
                          >
                            {stages.map((s) => (
                              <option key={s} value={s}>
                                {label[s]}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            className="expand-button"
                            onClick={() => {
                              setFocusedId(app.id);
                              setViewMode("list");
                            }}
                          >
                            Open details
                          </button>
                        </article>
                      );
                    })
                  ) : (
                    <small style={{ color: "var(--muted)", padding: "6px 0" }}>No roles here</small>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="application-list">
            {visible.map((app) => (
              <ApplicationCard
                key={app.id}
                app={app}
                today={today}
                assess={assess}
                fitBusy={fitBusy === app.id}
                patch={patch}
                remove={remove}
                focusExpand={focusedId === app.id}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Metric({ label: text, value }: { label: string; value: number }) {
  return (
    <div className="job-metric">
      <span>{text}</span>
      <b>{value}</b>
    </div>
  );
}

function Field({
  label: fieldLabel,
  required,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  type?: "text" | "url";
}) {
  return (
    <label className="field">
      {fieldLabel}
      {required && <i> required</i>}
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

function ApplicationCard({
  app,
  today,
  assess,
  fitBusy,
  patch,
  remove,
  focusExpand,
}: {
  app: Application;
  today: string;
  assess: (id: string) => void;
  fitBusy: boolean;
  patch: (id: string, changes: Partial<Application>) => void;
  remove: (id: string) => void;
  focusExpand: boolean;
}) {
  const [expanded, setExpanded] = useState(focusExpand);
  const [copilotBusy, setCopilotBusy] = useState(false);
  const [drafts, setDrafts] = useState(app.copilot_drafts);
  const [error, setError] = useState("");

  useEffect(() => {
    if (focusExpand) setExpanded(true);
  }, [focusExpand]);

  async function prepare() {
    setCopilotBusy(true);
    setError("");
    try {
      const r = await fetch("/api/applications/copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: app.id }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not prepare application kit.");
      setDrafts(d.drafts);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not prepare this application");
    } finally {
      setCopilotBusy(false);
    }
  }

  const isDue = Boolean(app.follow_up_date && app.follow_up_date <= today && !["rejected", "withdrawn"].includes(app.status));
  const scoreTitle =
    app.score === null
      ? "Run a role-fit check to score this opportunity"
      : `Priority score ${app.score}. Fit 60%, readiness 20%, recent momentum 10%, clear next action 10%.`;

  return (
    <article className="application-card">
      <div className="application-main">
        <div className="company-mark">{app.company.slice(0, 1).toUpperCase()}</div>
        <div className="application-title">
          <h3>{app.role_title}</h3>
          <p>
            {app.company}
            {app.location ? ` · ${app.location}` : ""}
          </p>
          {(app.next_action || app.follow_up_date) && (
            <small>
              {app.next_action && (
                <>
                  <b>Next:</b> {app.next_action}
                </>
              )}
              {app.follow_up_date && (
                <span className={isDue ? "due-flag" : ""}>
                  {app.next_action ? " · " : ""}
                  {isDue ? "Follow-up due" : "By"} {app.follow_up_date}
                </span>
              )}
            </small>
          )}
        </div>
        <span className="opportunity-score" title={scoreTitle}>
          {app.score === null ? "Unscored" : `${app.score} priority`}
        </span>
        <span className={`stage-pill stage-${app.status}`}>{label[app.status]}</span>
        <select
          aria-label={`Change ${app.role_title} stage`}
          className="stage-select"
          value={app.status}
          onChange={(e) => patch(app.id, { status: e.target.value as Stage })}
        >
          {stages.map((s) => (
            <option key={s} value={s}>
              {label[s]}
            </option>
          ))}
        </select>
        <button className="expand-button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          {expanded ? "Hide details" : "Open role"}
        </button>
      </div>

      {expanded && (
        <div className="application-details">
          <div className="application-actions">
            {app.job_url && (
              <a href={app.job_url} target="_blank" rel="noreferrer">
                Open job posting <ExternalLink size={13} />
              </a>
            )}
            <button onClick={() => assess(app.id)} disabled={fitBusy || !app.job_description}>
              {fitBusy ? (
                <>
                  <LoaderCircle className="spin" size={13} /> Checking evidence
                </>
              ) : (
                <>
                  <Sparkles size={13} /> {app.fit_report ? "Refresh role fit" : "Check my role fit"}
                </>
              )}
            </button>
            <button onClick={prepare} disabled={copilotBusy || !app.job_description}>
              {copilotBusy ? (
                <>
                  <LoaderCircle className="spin" size={13} /> Drafting
                </>
              ) : (
                <>
                  <Sparkles size={13} /> Prepare application kit
                </>
              )}
            </button>
            <button className="delete-application" onClick={() => remove(app.id)} aria-label="Remove role">
              <Trash2 size={13} />
            </button>
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="application-edit-grid">
            <label className="field">
              Next action
              <input
                defaultValue={app.next_action}
                onBlur={(e) => e.target.value !== app.next_action && patch(app.id, { next_action: e.target.value })}
                placeholder="What will move this forward?"
              />
            </label>
            <label className="field">
              Follow-up date
              <input
                type="date"
                defaultValue={app.follow_up_date || ""}
                onBlur={(e) => patch(app.id, { follow_up_date: e.target.value || null })}
              />
            </label>
            <label className="field full-field">
              Notes
              <textarea
                rows={2}
                defaultValue={app.notes}
                onBlur={(e) => e.target.value !== app.notes && patch(app.id, { notes: e.target.value })}
              />
            </label>
          </div>
          {app.job_description && (
            <details className="description-details">
              <summary>Job description saved</summary>
              <p>{app.job_description}</p>
            </details>
          )}
          {app.fit_report && <FitReport report={app.fit_report} />}
          {drafts && <CopilotKit drafts={drafts} />}
        </div>
      )}
    </article>
  );
}

function CopilotKit({ drafts }: { drafts: any }) {
  const [copied, setCopied] = useState("");
  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
    } catch {
      setCopied(`unavailable:${key}`);
    }
    setTimeout(() => setCopied(""), 2400);
  }
  return (
    <section className="copilot-kit">
      <div className="eyebrow">APPLICATION COPILOT · REVIEW BEFORE SENDING</div>
      <h4>{drafts.positioning}</h4>
      <Draft label="Cover letter draft" text={drafts.coverLetterDraft} onCopy={copy} copied={copied} />
      <Draft label="Recruiter outreach" text={drafts.outreachDraft} onCopy={copy} copied={copied} />
      {(Array.isArray(drafts.interviewStories) ? drafts.interviewStories : []).map((s: any, i: number) => (
        <article className="story-card" key={i}>
          <b>{s.theme}</b>
          <p>
            <strong>Question:</strong> {s.question}
          </p>
          <p>
            <strong>Use this evidence:</strong> {s.sourceEvidence}
          </p>
          <p>{s.answerOutline}</p>
        </article>
      ))}
      {Array.isArray(drafts.verifyBeforeUse) && drafts.verifyBeforeUse.length > 0 && (
        <ul className="verify-list">
          {drafts.verifyBeforeUse.map((x: string, i: number) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Draft({
  label: draftLabel,
  text,
  onCopy,
  copied,
}: {
  label: string;
  text: string;
  onCopy: (text: string, key: string) => void;
  copied: string;
}) {
  return (
    <details className="draft-details">
      <summary>{draftLabel}</summary>
      <p>{text}</p>
      <button onClick={() => onCopy(text, draftLabel)}>
        {copied === draftLabel ? "Copied" : copied === `unavailable:${draftLabel}` ? "Select text to copy" : "Copy draft"}
      </button>
    </details>
  );
}

function FitReport({ report }: { report: any }) {
  const reqs = Array.isArray(report.requirements) ? report.requirements : [];
  const gapSummary = reqs
    .filter((x: any) => x?.gap && x?.requirement)
    .map((x: any) => String(x.requirement))
    .slice(0, 3)
    .join(", ");

  return (
    <section className="fit-report">
      <div className="fit-report-title">
        <div>
          <span className="eyebrow">ROLE EVIDENCE REVIEW</span>
          <h4>{Number.isFinite(Number(report.overallFit)) ? Math.round(Number(report.overallFit)) : "—"}% fit signal</h4>
        </div>
        <p>{report.summary}</p>
      </div>
      {reqs.map((x: any, i: number) => (
        <div className="evidence-row" key={i}>
          <b>{x.requirement}</b>
          <span className="evidence-importance">{x.importance}</span>
          <p>{x.evidence ? `Your evidence: ${x.evidence}` : "No confirming evidence in your profile yet."}</p>
          {x.gap && <small>Gap to address: {x.gap}</small>}
        </div>
      ))}
      {(Array.isArray(report.nextActions) && report.nextActions.length > 0 || gapSummary) && (
        <div className="fit-next">
          {Array.isArray(report.nextActions) && report.nextActions.length > 0 && (
            <>
              <b>What to do next</b>
              <ul>
                {report.nextActions.map((x: string, i: number) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {gapSummary && (
            <div style={{ marginTop: 10 }}>
              <Link href={`/roadmap?gap=${encodeURIComponent(gapSummary)}`} className="quiet-link">
                Build a plan for these gaps <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </div>
      )}
      {Array.isArray(report.interviewThemes) && report.interviewThemes.length > 0 && (
        <div className="skill-chips">
          {report.interviewThemes.map((x: string, i: number) => (
            <span key={i}>Practice: {x}</span>
          ))}
        </div>
      )}
    </section>
  );
}
