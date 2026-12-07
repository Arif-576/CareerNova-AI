"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Columns3,
  ExternalLink,
  List,
  LoaderCircle,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";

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
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stage, setStage] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"priority" | "updated" | "followup">("priority");
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fitBusy, setFitBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [focusedId, setFocusedId] = useState("");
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

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFocusedId(params.get("focus") || "");
    if (params.get("add") === "1") setOpen(true);
  }, []);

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
          <h1>
            Make every application
            <br />a little more <span>intentional.</span>
          </h1>
          <p>Keep the role, your evidence, the gaps, and your next move connected.</p>
        </div>
        <button
          className="button button-primary"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="add-role-form"
        >
          <Plus size={15} /> Add a role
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
              <p>Paste the job description to see how your experience maps to this specific role.</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="plain-close">
              Close
            </button>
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
            <h2>Your roles ({visible.length})</h2>
            <p>Role fit is based on the profile and job description you provide.</p>
          </div>
          <div className="view-toggle" role="group" aria-label="Pipeline view mode">
            <button type="button" className={viewMode === "list" ? "active" : ""} onClick={() => setViewMode("list")}>
              <List size={14} /> List
            </button>
            <button type="button" className={viewMode === "board" ? "active" : ""} onClick={() => setViewMode("board")}>
              <Columns3 size={14} /> Board
            </button>
          </div>
        </div>

        <div className="job-toolbar">
          <label className="job-search-box" aria-label="Search roles">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, role, location, or next step…"
            />
          </label>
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

        {loading ? (
          <div className="job-empty" role="status">
            <LoaderCircle className="spin" /> Loading your roles…
          </div>
        ) : !visible.length ? (
          <div className="job-empty">
            <div className="empty-mark">
              <BriefcaseBusiness size={18} />
            </div>
            <b>{items.length ? "No roles match your current search or stage filter." : "Your next opportunity starts with one role."}</b>
            <p>Add a role you’re considering. Nova can compare its requirements with experience you’ve actually shared.</p>
            {!items.length && (
              <button className="button button-primary" onClick={() => setOpen(true)}>
                <Plus size={14} /> Add your first role
              </button>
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
                    <small style={{ color: "#64748b", padding: "6px 0" }}>No roles here</small>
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
  return (
    <section className="fit-report">
      <div className="fit-report-title">
        <div>
          <span className="eyebrow">ROLE EVIDENCE REVIEW</span>
          <h4>{Number.isFinite(Number(report.overallFit)) ? Math.round(Number(report.overallFit)) : "—"}% fit signal</h4>
        </div>
        <p>{report.summary}</p>
      </div>
      {(Array.isArray(report.requirements) ? report.requirements : []).map((x: any, i: number) => (
        <div className="evidence-row" key={i}>
          <b>{x.requirement}</b>
          <span className="evidence-importance">{x.importance}</span>
          <p>{x.evidence ? `Your evidence: ${x.evidence}` : "No confirming evidence in your profile yet."}</p>
          {x.gap && <small>Gap to address: {x.gap}</small>}
        </div>
      ))}
      {Array.isArray(report.nextActions) && report.nextActions.length > 0 && (
        <div className="fit-next">
          <b>What to do next</b>
          <ul>
            {report.nextActions.map((x: string, i: number) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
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
