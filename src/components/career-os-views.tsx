"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  CalendarClock,
  Check,
  Copy,
  HeartPulse,
  LoaderCircle,
  MessageSquarePlus,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";

type Memory = {
  id: string;
  category: string;
  title: string;
  detail: string;
  evidence: string;
  pinned?: boolean;
  created_at: string;
};

type Contact = {
  id: string;
  full_name: string;
  company: string;
  role_title: string;
  email: string;
  linkedin_url: string;
  relationship: string;
  referral_status: string;
  next_follow_up: string | null;
  notes: string;
};

type Interaction = {
  id: string;
  contact_id: string;
  interaction_type: string;
  summary: string;
  occurred_at: string;
};

type Application = { id: string; company: string; role_title: string; status: string };

type Offer = {
  id: string;
  company: string;
  role_title: string;
  status: string;
  base_salary: number | null;
  bonus: number | null;
  equity: string;
  location: string;
  deadline: string | null;
  notes: string;
  currency: string;
};

type Interview = {
  id: string;
  role: string;
  question: string;
  evaluation: Record<string, any>;
  created_at: string;
  interview_stage: string;
  outcome: string;
  outcome_notes: string;
  feedback_used: boolean;
  application_id: string | null;
};

type Data = {
  memories: Memory[];
  contacts: Contact[];
  interactions: Interaction[];
  offers: Offer[];
  interviews: Interview[];
  applications: Application[];
  health: {
    score: number;
    parts: Record<string, number>;
    actions30d: number;
    openRoles: number;
    networkFollowUps: number;
  };
  interviewSummary: {
    total: number;
    feedbackUsed: number;
    reportedOutcomes: number;
    byOutcome: Record<string, number>;
    trend: { week: string; sessions: number; advanced: number; offers: number; avgScore: number | null }[];
  };
  outcomes: { applications: number; interviews: number; offers: number; accepted: number; conversion: number };
};

const MEMORY_CATEGORIES = ["all", "achievement", "story", "strength", "preference", "constraint", "feedback"] as const;
const REFERRAL_FILTERS = ["all", "due", "none", "requested", "offered", "submitted", "declined"] as const;

function useCareerOS() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/career-os");
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not load your career records.");
      setData(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t load your career records. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async (payload: Record<string, unknown>) => {
    const r = await fetch("/api/career-os", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || "Could not save record.");
    await load();
    return d.result;
  };

  return { data, error, loading, save, refresh: load };
}

function PageHead({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="tool-intro career-os-intro">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </section>
  );
}

function Loading({ error, loading, onRetry }: { error: string; loading: boolean; onRetry: () => void }) {
  return error ? (
    <div>
      <p className="form-error" role="alert">
        {error}
      </p>
      <button className="button button-secondary" onClick={onRetry} disabled={loading}>
        Try again
      </button>
    </div>
  ) : (
    <div className="loading-state" role="status">
      <LoaderCircle className="spin" /> Loading your career records…
    </div>
  );
}

export function CareerMemoryView() {
  const { data, error, loading, save, refresh } = useCareerOS();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<(typeof MEMORY_CATEGORIES)[number]>("all");
  const [copiedId, setCopiedId] = useState("");
  const [actionId, setActionId] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setSearch(q);
  }, []);

  const filteredMemories = useMemo(() => {
    const list = data?.memories || [];
    const q = search.trim().toLowerCase();
    return [...list]
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
      .filter((m) => {
        if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
        if (!q) return true;
        return `${m.title} ${m.detail} ${m.evidence} ${m.category}`.toLowerCase().includes(q);
      });
  }, [data?.memories, search, categoryFilter]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setNotice("");
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await save({
        action: "memory.create",
        category: f.get("category"),
        title: f.get("title"),
        detail: f.get("detail"),
        evidence: f.get("evidence"),
      });
      form.reset();
      setNotice("Saved to your career memory.");
    } catch (x) {
      setNotice(x instanceof Error ? x.message : "Could not save memory");
    } finally {
      setBusy(false);
    }
  }

  async function togglePin(m: Memory) {
    setActionId(m.id);
    setNotice("");
    try {
      await save({ action: "memory.pin", id: m.id, pinned: !m.pinned });
      setNotice(!m.pinned ? "Pinned to top of career memory." : "Removed pin.");
    } catch (x) {
      setNotice(x instanceof Error ? x.message : "Could not update pin.");
    } finally {
      setActionId("");
    }
  }

  async function removeMemory(m: Memory) {
    if (!window.confirm(`Remove "${m.title}" from your career memory?`)) return;
    setActionId(m.id);
    setNotice("");
    try {
      await save({ action: "memory.delete", id: m.id });
      setNotice("Memory deleted.");
    } catch (x) {
      setNotice(x instanceof Error ? x.message : "Could not delete memory.");
    } finally {
      setActionId("");
    }
  }

  async function copyMemory(m: Memory) {
    const text = [m.title, m.detail, m.evidence ? `Evidence: ${m.evidence}` : ""].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setNotice("Copy failed. Select and copy text manually.");
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> CAREER OPERATING SYSTEM
        </div>
      </header>
      <PageHead
        eyebrow="CAREER MEMORY · HEALTH"
        title="Keep your career context compounding."
        description="Save accomplishments, stories, preferences, and feedback once. Search, pin, and reuse the evidence as you prepare for roles and interviews."
      />
      {!data ? (
        <Loading error={error} loading={loading} onRetry={refresh} />
      ) : (
        <>
          <section className="health-layout">
            <article className="panel health-score-card">
              <span className="health-icon">
                <HeartPulse size={17} />
              </span>
              <div className="health-score">
                {data.health.score}
                <small>/100</small>
              </div>
              <h2>Career health</h2>
              <p>A momentum signal based on recent activity, a live pipeline, interview practice, relationships, and saved career evidence.</p>
              <Link className="quiet-link" href="/insights">
                Open job-search analytics <ArrowRight size={13} />
              </Link>
            </article>
            <div className="panel health-breakdown">
              <div className="panel-heading">
                <div>
                  <h2>What moves your score</h2>
                  <p>Each area has a clear action you can take.</p>
                </div>
              </div>
              {[
                ["Consistency", "Job-search actions in the past 30 days", data.health.parts.consistency, "/dashboard"],
                ["Active pipeline", "Roles still moving forward", data.health.parts.pipeline, "/applications"],
                ["Interview readiness", "Practice sessions completed", data.health.parts.interviewPractice, "/interview-intelligence"],
                ["Relationships", "Contacts and logged conversations", data.health.parts.relationships, "/network"],
                ["Career memory", "Evidence and stories captured", data.health.parts.careerMemory, "/career-os"],
              ].map(([name, desc, val, href]) => (
                <Link className="health-factor" href={String(href)} key={String(name)}>
                  <span>
                    <b>{String(name)}</b>
                    <small>{String(desc)}</small>
                  </span>
                  <i>
                    <em style={{ width: `${Number(val)}%` }} />
                  </i>
                  <strong>{String(val)}</strong>
                </Link>
              ))}
            </div>
          </section>

          <div className="career-memory-layout">
            <section className="panel memory-form-panel">
              <div className="panel-heading">
                <div>
                  <h2>Add durable career context</h2>
                  <p>Specific proof is more useful than broad claims.</p>
                </div>
                <BookOpenCheck size={17} />
              </div>
              <form className="career-form" onSubmit={submit}>
                <label className="field">
                  Record type
                  <select name="category">
                    <option value="achievement">Achievement</option>
                    <option value="story">Interview story</option>
                    <option value="strength">Strength</option>
                    <option value="preference">Work preference</option>
                    <option value="constraint">Constraint</option>
                    <option value="feedback">Feedback received</option>
                  </select>
                </label>
                <label className="field">
                  Short title
                  <input name="title" required minLength={2} maxLength={160} placeholder="Reduced onboarding time by 30%" />
                </label>
                <label className="field">
                  What happened?
                  <textarea
                    name="detail"
                    required
                    minLength={2}
                    maxLength={4000}
                    rows={4}
                    placeholder="Describe the situation, action, result, and what you learned."
                  />
                </label>
                <label className="field">
                  Evidence or source (optional)
                  <input name="evidence" maxLength={2000} placeholder="Metric, project, review, or who can verify it" />
                </label>
                <button className="button button-primary" disabled={busy}>
                  {busy ? <LoaderCircle className="spin" size={14} /> : <Plus size={14} />}Save to career memory
                </button>
                {notice && <small role="status">{notice}</small>}
              </form>
            </section>

            <section className="panel memory-list-panel">
              <div className="panel-heading">
                <div>
                  <h2>Your career memory</h2>
                  <p>
                    {filteredMemories.length} of {data.memories.length} record{data.memories.length === 1 ? "" : "s"} · private to your account
                  </p>
                </div>
              </div>

              <div className="memory-search-bar">
                <label className="job-search-box" aria-label="Search career memory">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search accomplishments, metrics, stories…"
                  />
                </label>
              </div>

              <div className="memory-filter-tabs" role="tablist" aria-label="Filter career memories by category">
                {MEMORY_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={categoryFilter === cat ? "active" : ""}
                    onClick={() => setCategoryFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredMemories.length ? (
                filteredMemories.map((m) => (
                  <article className="memory-item" key={m.id}>
                    <div className="memory-item-head">
                      <span className="memory-category">
                        {m.category.replace("_", " ")}
                        {m.pinned ? " · Pinned" : ""}
                      </span>
                      <div className="memory-actions">
                        <button
                          type="button"
                          className={m.pinned ? "pinned" : ""}
                          disabled={actionId === m.id}
                          onClick={() => void togglePin(m)}
                          aria-label={m.pinned ? `Unpin ${m.title}` : `Pin ${m.title}`}
                        >
                          <Pin size={12} /> {m.pinned ? "Pinned" : "Pin"}
                        </button>
                        <button type="button" onClick={() => void copyMemory(m)} aria-label={`Copy ${m.title}`}>
                          <Copy size={12} /> {copiedId === m.id ? "Copied" : "Copy"}
                        </button>
                        <button
                          type="button"
                          disabled={actionId === m.id}
                          onClick={() => void removeMemory(m)}
                          aria-label={`Delete ${m.title}`}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <h3>{m.title}</h3>
                    <p>{m.detail}</p>
                    {m.evidence && <small>Evidence: {m.evidence}</small>}
                  </article>
                ))
              ) : (
                <div className="empty-panel compact">
                  <p>
                    {data.memories.length
                      ? "No saved memories match this search or category filter."
                      : "Capture a result or story you want to remember. Over time, this becomes a personal evidence base for applications and interviews."}
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function buildOutreachMessage(c: Contact, template: "referral" | "followup" | "thankyou") {
  const firstName = c.full_name.split(" ")[0] || c.full_name;
  const companyPart = c.company ? ` at ${c.company}` : "";
  const rolePart = c.role_title ? ` (${c.role_title})` : "";

  if (template === "referral") {
    return `Hi ${firstName},\n\nHope you’re doing well. I’ve been following the work your team is doing${companyPart} and recently noticed an open role that aligns closely with my background.\n\nIf you’re open to it, I’d love to share a quick 3-bullet summary of my relevant projects and ask whether you’d be comfortable referring me or sharing any context on the team.\n\nNo pressure at all—thanks for considering!\n\nBest,`;
  }
  if (template === "thankyou") {
    return `Hi ${firstName},\n\nThank you again for taking the time to speak with me about your experience${rolePart}${companyPart}. Hearing your perspective on the team’s priorities was super helpful.\n\nI’ll keep you posted as I take the next steps, and I’m grateful for your advice.\n\nWarmly,`;
  }
  return `Hi ${firstName},\n\nWanted to check in and say hello! Since we last connected${companyPart}, I’ve been refining my projects and continuing my search.\n\nWould love to hear how things are going on your side whenever you have a spare moment.\n\nBest,`;
}

export function CareerCRMView() {
  const { data, error, loading, save, refresh } = useCareerOS();
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<(typeof REFERRAL_FILTERS)[number]>("all");
  const [openOutreachId, setOpenOutreachId] = useState<string | null>(null);
  const [templateType, setTemplateType] = useState<"referral" | "followup" | "thankyou">("referral");
  const [copiedId, setCopiedId] = useState("");

  const today = new Date().toISOString().slice(0, 10);
  const due = data?.contacts.filter((c) => c.next_follow_up && c.next_follow_up <= today) || [];
  const activeReferrals =
    data?.contacts.filter((c) => ["requested", "offered", "submitted"].includes(c.referral_status)).length || 0;

  const filteredContacts = useMemo(() => {
    const list = data?.contacts || [];
    const q = search.trim().toLowerCase();
    return list.filter((c) => {
      if (filter === "due") {
        if (!c.next_follow_up || c.next_follow_up > today) return false;
      } else if (filter !== "all" && c.referral_status !== filter) {
        return false;
      }
      if (!q) return true;
      return `${c.full_name} ${c.company} ${c.role_title} ${c.relationship} ${c.notes}`.toLowerCase().includes(q);
    });
  }, [data?.contacts, search, filter, today]);

  async function addContact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await save({
        action: "contact.create",
        full_name: f.get("full_name"),
        company: f.get("company"),
        role_title: f.get("role_title"),
        email: f.get("email"),
        linkedin_url: f.get("linkedin_url"),
        relationship: f.get("relationship"),
        next_follow_up: f.get("next_follow_up") || undefined,
        notes: f.get("notes"),
      });
      form.reset();
      setMessage("Contact saved.");
    } catch (x) {
      setMessage(x instanceof Error ? x.message : "Could not save contact");
    }
  }

  async function logInteraction(e: FormEvent<HTMLFormElement>, contactId: string) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await save({
        action: "interaction.create",
        contact_id: contactId,
        interaction_type: f.get("interaction_type"),
        summary: f.get("summary"),
      });
      form.reset();
      setMessage("Conversation added to your relationship history.");
    } catch (x) {
      setMessage(x instanceof Error ? x.message : "Could not save conversation");
    }
  }

  async function copyOutreach(contact: Contact) {
    const draft = buildOutreachMessage(contact, templateType);
    try {
      await navigator.clipboard.writeText(draft);
      setCopiedId(contact.id);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setMessage("Could not copy draft automatically.");
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> CAREER CRM
        </div>
      </header>
      <PageHead
        eyebrow="CAREER CRM · REFERRALS"
        title="Build relationships with follow-through."
        description="Keep context, log real conversations, draft outreach in one click, and track referral progress without turning relationships into a contact dump."
      />
      {!data ? (
        <Loading error={error} loading={loading} onRetry={refresh} />
      ) : (
        <>
          <div className="os-kpis">
            <Kpi value={data.contacts.length} label="Career contacts" />
            <Kpi value={activeReferrals} label="Referrals in motion" />
            <Kpi value={data.interactions.length} label="Conversations logged" />
            <Kpi value={due.length} label="Follow-ups due" />
          </div>

          <div className="career-crm-layout">
            <section className="panel crm-form-panel">
              <div className="panel-heading">
                <div>
                  <h2>Add a relationship</h2>
                  <p>Record only details that help you follow up thoughtfully.</p>
                </div>
                <Users size={17} />
              </div>
              <form className="career-form" onSubmit={addContact}>
                <div className="career-form-grid">
                  <label className="field">
                    Name
                    <input name="full_name" required maxLength={160} />
                  </label>
                  <label className="field">
                    Relationship
                    <select name="relationship">
                      {["Recruiter", "Hiring manager", "Peer", "Mentor", "Alumni", "Other"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Company
                    <input name="company" maxLength={160} />
                  </label>
                  <label className="field">
                    Role
                    <input name="role_title" maxLength={160} />
                  </label>
                  <label className="field">
                    Email
                    <input name="email" type="email" />
                  </label>
                  <label className="field">
                    LinkedIn URL
                    <input name="linkedin_url" type="url" placeholder="https://…" />
                  </label>
                  <label className="field">
                    Follow up on
                    <input name="next_follow_up" type="date" />
                  </label>
                  <label className="field">
                    Private context
                    <input name="notes" maxLength={2000} placeholder="How you met, shared context…" />
                  </label>
                </div>
                <button className="button button-primary">
                  <Plus size={14} />Save contact
                </button>
                {message && <small role="status">{message}</small>}
              </form>
            </section>

            <section className="panel crm-list-panel">
              <div className="panel-heading">
                <div>
                  <h2>Relationship & referral pipeline</h2>
                  <p>Upcoming follow-ups first · {filteredContacts.length} shown.</p>
                </div>
                <CalendarClock size={17} />
              </div>

              <div className="memory-search-bar">
                <label className="job-search-box" aria-label="Search contacts and referrals">
                  <Search size={15} />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by name, company, role, or notes…"
                  />
                </label>
              </div>

              <div className="memory-filter-tabs" role="tablist" aria-label="Filter contacts by referral or due status">
                {REFERRAL_FILTERS.map((f) => (
                  <button key={f} type="button" className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
                    {f === "due" ? `Due (${due.length})` : f}
                  </button>
                ))}
              </div>

              {filteredContacts.length ? (
                filteredContacts.map((c) => {
                  const history = data.interactions.filter((i) => i.contact_id === c.id);
                  const isDue = Boolean(c.next_follow_up && c.next_follow_up <= today);
                  const outreachOpen = openOutreachId === c.id;
                  return (
                    <article className="contact-card" key={c.id}>
                      <div className="contact-card-head">
                        <div>
                          <h3>{c.full_name}</h3>
                          <p>{[c.role_title, c.company].filter(Boolean).join(" · ") || c.relationship}</p>
                        </div>
                        <span className={`referral-state state-${c.referral_status}`}>
                          {c.referral_status.replace("_", " ")}
                        </span>
                      </div>
                      <div className="contact-meta">
                        {c.relationship}
                        {c.next_follow_up ? (
                          <span className={isDue ? "due-flag" : ""}>
                            {" "}
                            · {isDue ? "Follow-up due" : "Follow up"} {c.next_follow_up}
                          </span>
                        ) : (
                          " · no follow-up scheduled"
                        )}
                        {c.email ? ` · ${c.email}` : ""}
                      </div>

                      <div className="contact-controls">
                        <label className="contact-referral-state">
                          Referral status
                          <select
                            value={c.referral_status}
                            onChange={(e) => {
                              void save({ action: "contact.update", id: c.id, referral_status: e.target.value })
                                .then(() => setMessage("Referral status saved."))
                                .catch((x) => setMessage(x.message));
                            }}
                          >
                            {["none", "requested", "offered", "submitted", "declined"].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        </label>
                        <label className="contact-referral-state">
                          Next follow-up
                          <input
                            type="date"
                            value={c.next_follow_up || ""}
                            onChange={(e) => {
                              void save({ action: "contact.update", id: c.id, next_follow_up: e.target.value || null })
                                .then(() => setMessage("Follow-up date saved."))
                                .catch((x) => setMessage(x.message));
                            }}
                          />
                        </label>
                      </div>

                      {c.notes && <p className="contact-notes">{c.notes}</p>}

                      <div className="contact-controls">
                        <button
                          type="button"
                          className="plain-close"
                          onClick={() => setOpenOutreachId(outreachOpen ? null : c.id)}
                        >
                          <MessageSquarePlus size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
                          {outreachOpen ? "Hide outreach draft" : "Outreach template"}
                        </button>
                        {c.linkedin_url && (
                          <a className="quiet-link" href={c.linkedin_url} target="_blank" rel="noreferrer">
                            Open LinkedIn <ArrowRight size={12} />
                          </a>
                        )}
                      </div>

                      {outreachOpen && (
                        <div className="outreach-box">
                          <div className="outreach-box-head">
                            <div className="memory-filter-tabs" style={{ marginBottom: 0 }}>
                              {(
                                [
                                  ["referral", "Referral request"],
                                  ["followup", "Warm check-in"],
                                  ["thankyou", "Thank you"],
                                ] as const
                              ).map(([key, labelText]) => (
                                <button
                                  key={key}
                                  type="button"
                                  className={templateType === key ? "active" : ""}
                                  onClick={() => setTemplateType(key)}
                                >
                                  {labelText}
                                </button>
                              ))}
                            </div>
                            <button type="button" className="plain-close" onClick={() => void copyOutreach(c)}>
                              <Copy size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                              {copiedId === c.id ? "Copied" : "Copy"}
                            </button>
                          </div>
                          <pre>{buildOutreachMessage(c, templateType)}</pre>
                        </div>
                      )}

                      <details className="contact-history">
                        <summary>
                          {history.length} logged interaction{history.length === 1 ? "" : "s"}
                        </summary>
                        {history.map((i) => (
                          <p key={i.id}>
                            <b>{i.interaction_type}</b> · {new Date(i.occurred_at).toLocaleDateString()} — {i.summary}
                          </p>
                        ))}
                      </details>

                      <form className="interaction-form" onSubmit={(e) => void logInteraction(e, c.id)}>
                        <select name="interaction_type" aria-label={`Interaction type with ${c.full_name}`}>
                          {["message", "meeting", "referral", "thank_you", "follow_up", "note"].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                        <input
                          name="summary"
                          required
                          minLength={2}
                          maxLength={2000}
                          placeholder="What happened? Capture the useful context."
                          aria-label={`Conversation note for ${c.full_name}`}
                        />
                        <button className="button" aria-label={`Log interaction with ${c.full_name}`}>
                          <Plus size={13} />Log
                        </button>
                      </form>
                    </article>
                  );
                })
              ) : (
                <div className="empty-panel compact">
                  <p>
                    {data.contacts.length
                      ? "No contacts match your current search or filter."
                      : "Save the first person you want to build a professional relationship with."}
                  </p>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export function InterviewIntelligenceView() {
  const { data, error, loading, save, refresh } = useCareerOS();
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function update(i: Interview, outcome: string) {
    setSaving(i.id);
    try {
      await save({
        action: "interview.outcome",
        id: i.id,
        outcome,
        outcome_notes: i.outcome_notes || "",
        interview_stage: i.interview_stage,
        application_id: i.application_id,
        feedback_used: i.feedback_used,
      });
      setNotice("Interview outcome saved.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save outcome");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> INTERVIEW INTELLIGENCE
        </div>
      </header>
      <PageHead
        eyebrow="INTERVIEW INTELLIGENCE"
        title="Turn every interview into better preparation."
        description="Review practice patterns and record real outcomes. Your history helps you see whether feedback is changing your results."
      />
      <p className="privacy-note">
        Practice scores are model feedback, not objective hiring assessments. Outcome tracking is based on what you report.
      </p>
      {!data ? (
        <Loading error={error} loading={loading} onRetry={refresh} />
      ) : (
        <>
          <div className="os-kpis">
            <Kpi value={data.interviewSummary.total} label="Practice & interview records" />
            <Kpi value={data.interviewSummary.feedbackUsed} label="Feedback loops used" />
            <Kpi value={data.interviewSummary.reportedOutcomes} label="Outcomes recorded" />
            <Kpi value={data.interviewSummary.byOutcome.offers || 0} label="Offer outcomes" />
          </div>

          <section className="panel interview-trend-panel">
            <div className="panel-heading">
              <div>
                <h2>Preparation over time</h2>
                <p>Weekly practice sessions and average confidence score.</p>
              </div>
              <Link className="quiet-link" href="/interview">
                Open simulator <ArrowRight size={13} />
              </Link>
            </div>
            {data.interviewSummary.trend.length ? (
              <div className="interview-trend">
                {data.interviewSummary.trend.map((w) => (
                  <div className="interview-week" key={w.week}>
                    <div className="trend-bar-wrap">
                      <i style={{ height: `${Math.max(5, w.avgScore ?? 0)}%` }} />
                      <b>{w.sessions}</b>
                    </div>
                    <small>{w.week}</small>
                    <span>{w.avgScore === null ? "No score" : `${w.avgScore}% confidence`}</span>
                    <em>
                      {w.advanced} advanced · {w.offers} offers
                    </em>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-panel compact">
                <p>Complete a practice session to start seeing preparation patterns.</p>
                <Link className="quiet-link" href="/interview">
                  Practice an answer <ArrowRight size={13} />
                </Link>
              </div>
            )}
          </section>

          <section className="panel interview-history-panel">
            <div className="panel-heading">
              <div>
                <h2>Interview record</h2>
                <p>Update outcomes when you hear back. The feedback loop is most useful when complete.</p>
              </div>
            </div>
            {data.interviews.length ? (
              data.interviews.map((i) => {
                const score = [i.evaluation?.confidence, i.evaluation?.clarity, i.evaluation?.relevance]
                  .map(Number)
                  .filter(Number.isFinite);
                const avg = score.length ? Math.round(score.reduce((a, b) => a + b, 0) / score.length) : null;
                return (
                  <article className="interview-record" key={i.id}>
                    <div className="interview-record-main">
                      <div>
                        <h3>{i.role || "Interview practice"}</h3>
                        <p>{i.question}</p>
                        <small>
                          {new Date(i.created_at).toLocaleDateString()} ·{" "}
                          {avg === null ? "No score" : `${avg}% average practice score`}
                        </small>
                      </div>
                      <label className="career-stage">
                        Type
                        <select
                          value={i.interview_stage}
                          onChange={(e) => {
                            void save({
                              action: "interview.outcome",
                              id: i.id,
                              outcome: i.outcome,
                              outcome_notes: i.outcome_notes || "",
                              interview_stage: e.target.value,
                              feedback_used: i.feedback_used,
                            })
                              .then(() => setNotice("Interview stage updated."))
                              .catch((x) => setNotice(x.message));
                          }}
                        >
                          {["practice", "screen", "technical", "onsite", "final"].map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="career-stage">
                        Role
                        <select
                          value={i.application_id || ""}
                          onChange={(e) => {
                            void save({
                              action: "interview.outcome",
                              id: i.id,
                              outcome: i.outcome,
                              outcome_notes: i.outcome_notes || "",
                              interview_stage: i.interview_stage,
                              application_id: e.target.value || null,
                              feedback_used: i.feedback_used,
                            })
                              .then(() => setNotice("Interview linked to role."))
                              .catch((x) => setNotice(x.message));
                          }}
                        >
                          <option value="">Not linked</option>
                          {(data.applications || []).map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.role_title} · {a.company}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="feedback-used">
                        <input
                          type="checkbox"
                          checked={i.feedback_used}
                          onChange={(e) => {
                            void save({
                              action: "interview.outcome",
                              id: i.id,
                              outcome: i.outcome,
                              outcome_notes: i.outcome_notes || "",
                              interview_stage: i.interview_stage,
                              application_id: i.application_id,
                              feedback_used: e.target.checked,
                            })
                              .then(() => setNotice("Feedback loop updated."))
                              .catch((x) => setNotice(x.message));
                          }}
                        />{" "}
                        I used this feedback
                      </label>
                    </div>
                    <div className="outcome-actions">
                      <span>Outcome</span>
                      {["unreported", "advanced", "rejected", "offer", "withdrew"].map((o) => (
                        <button
                          key={o}
                          className={i.outcome === o ? "selected" : ""}
                          disabled={saving === i.id}
                          onClick={() => update(i, o)}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="empty-panel compact">
                <p>No interview sessions saved yet.</p>
                <Link className="quiet-link" href="/interview">
                  Practice your first answer <ArrowRight size={13} />
                </Link>
              </div>
            )}
            {notice && <small role="status">{notice}</small>}
          </section>
        </>
      )}
    </div>
  );
}

type NegotiationPlaybook = {
  strategySummary: string;
  recommendedAsk: string;
  leveragePoints: string[];
  emailDraft: string;
  objectionResponses: { objection: string; reply: string }[];
};

export function OfferOutcomeView() {
  const { data, error, loading, save, refresh } = useCareerOS();
  const [notice, setNotice] = useState("");
  const [openOfferId, setOpenOfferId] = useState<string | null>(null);
  const [negPriority, setNegPriority] = useState<"base" | "equity" | "signing" | "scope">("base");
  const [competingContext, setCompetingContext] = useState("");
  const [negBusyId, setNegBusyId] = useState<string | null>(null);
  const [negError, setNegError] = useState("");
  const [playbooks, setPlaybooks] = useState<Record<string, NegotiationPlaybook>>({});
  const [copiedId, setCopiedId] = useState("");

  async function generatePlaybook(offerId: string) {
    setNegBusyId(offerId);
    setNegError("");
    try {
      const r = await fetch("/api/career-os/negotiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          offerId,
          priority: negPriority,
          competingContext: competingContext.trim() || undefined,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(d.error || "Could not build negotiation script.");
      if (d.playbook) {
        setPlaybooks((prev) => ({ ...prev, [offerId]: d.playbook }));
      }
    } catch (e) {
      setNegError(e instanceof Error ? e.message : "Could not generate negotiation script.");
    } finally {
      setNegBusyId(null);
    }
  }

  async function copyDraft(offerId: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(offerId);
      setTimeout(() => setCopiedId(""), 2000);
    } catch {
      setNotice("Could not copy automatically. Select the draft text to copy.");
    }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await save({
        action: "offer.create",
        application_id: f.get("application_id") || null,
        currency: f.get("currency"),
        company: f.get("company"),
        role_title: f.get("role_title"),
        status: f.get("status"),
        base_salary: f.get("base_salary") ? Number(f.get("base_salary")) : null,
        bonus: f.get("bonus") ? Number(f.get("bonus")) : null,
        equity: f.get("equity"),
        location: f.get("location"),
        deadline: f.get("deadline") || null,
        notes: f.get("notes"),
      });
      form.reset();
      setNotice("Offer saved.");
    } catch (x) {
      setNotice(x instanceof Error ? x.message : "Could not save offer");
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> OUTCOMES & OFFERS
        </div>
      </header>
      <PageHead
        eyebrow="OUTCOME ANALYTICS · OFFER TRACKER"
        title="Make career decisions with your full history."
        description="Track opportunities through interview and offer outcomes. Keep terms and deadlines together, then learn from the patterns across your search."
      />
      {!data ? (
        <Loading error={error} loading={loading} onRetry={refresh} />
      ) : (
        <>
          <div className="os-kpis">
            <Kpi value={data.outcomes.applications} label="Roles tracked" />
            <Kpi value={data.outcomes.interviews} label="Interview records" />
            <Kpi value={data.outcomes.offers} label="Offers logged" />
            <Kpi value={`${data.outcomes.conversion}%`} label="Roles → interview records" />
          </div>
          <div className="career-memory-layout">
            <section className="panel offer-form-panel">
              <div className="panel-heading">
                <div>
                  <h2>Record an offer</h2>
                  <p>Save the terms and decision deadline in one place.</p>
                </div>
                <BriefcaseBusiness size={17} />
              </div>
              <form className="career-form" onSubmit={submit}>
                <div className="career-form-grid">
                  <label className="field">
                    Company
                    <input name="company" required maxLength={120} />
                  </label>
                  <label className="field">
                    Role
                    <input name="role_title" required maxLength={160} />
                  </label>
                  <label className="field">
                    Link tracked role
                    <select name="application_id">
                      <option value="">Manual offer</option>
                      {(data?.applications || []).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.role_title} · {a.company}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Currency
                    <select name="currency">
                      {["USD", "INR", "EUR", "GBP", "CAD", "AUD"].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Base salary
                    <input name="base_salary" type="number" min="0" max="100000000" />
                  </label>
                  <label className="field">
                    Bonus
                    <input name="bonus" type="number" min="0" max="100000000" />
                  </label>
                  <label className="field">
                    Equity
                    <input name="equity" maxLength={300} placeholder="Vesting, shares, options…" />
                  </label>
                  <label className="field">
                    Location
                    <input name="location" maxLength={160} />
                  </label>
                  <label className="field">
                    Offer deadline
                    <input name="deadline" type="date" />
                  </label>
                  <label className="field">
                    Status
                    <select name="status">
                      {["considering", "negotiating", "accepted", "declined", "expired"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="field">
                  Notes
                  <textarea name="notes" rows={3} maxLength={4000} placeholder="Benefits, role scope, questions to resolve…" />
                </label>
                <button className="button button-primary">
                  <Plus size={14} />Save offer
                </button>
                {notice && <small role="status">{notice}</small>}
              </form>
            </section>
            <section className="panel offer-list-panel">
              <div className="panel-heading">
                <div>
                  <h2>Offer history</h2>
                  <p>Compare the complete package and your decision.</p>
                </div>
              </div>
              {data.offers.length ? (
                data.offers.map((o) => {
                  const annualCash = (o.base_salary || 0) + (o.bonus || 0);
                  const isNegOpen = openOfferId === o.id;
                  const playbook = playbooks[o.id];
                  return (
                    <article className="offer-record" key={o.id}>
                      <div>
                        <span className={`referral-state state-${o.status}`}>{o.status}</span>
                        <label className="offer-status">
                          Update
                          <select
                            value={o.status}
                            onChange={(e) => {
                              void save({ action: "offer.update", id: o.id, status: e.target.value }).catch((x) =>
                                setNotice(x.message),
                              );
                            }}
                          >
                            {["considering", "negotiating", "accepted", "declined", "expired"].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </label>
                        <h3>{o.role_title}</h3>
                        <p>
                          {o.company}
                          {o.location ? ` · ${o.location}` : ""}
                        </p>
                      </div>
                      <div className="offer-terms">
                        {o.base_salary != null && (
                          <b>
                            {new Intl.NumberFormat(undefined, {
                              style: "currency",
                              currency: o.currency || "USD",
                              maximumFractionDigits: 0,
                            }).format(o.base_salary)}
                            <small> base</small>
                          </b>
                        )}
                        {o.bonus != null && (
                          <span>
                            Bonus{" "}
                            {new Intl.NumberFormat(undefined, {
                              style: "currency",
                              currency: o.currency || "USD",
                              maximumFractionDigits: 0,
                            }).format(o.bonus)}
                          </span>
                        )}
                        {annualCash > 0 && o.bonus != null && (
                          <span style={{ fontWeight: 600, color: "var(--ink)" }}>
                            Annual cash:{" "}
                            {new Intl.NumberFormat(undefined, {
                              style: "currency",
                              currency: o.currency || "USD",
                              maximumFractionDigits: 0,
                            }).format(annualCash)}
                          </span>
                        )}
                        {o.equity && <span>{o.equity}</span>}
                        {o.deadline && <span>Decision by {o.deadline}</span>}
                      </div>
                      {o.notes && <p className="contact-notes">{o.notes}</p>}

                      <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
                        <button
                          type="button"
                          className="plain-close"
                          onClick={() => {
                            setOpenOfferId(isNegOpen ? null : o.id);
                            setNegError("");
                          }}
                        >
                          <Sparkles size={13} style={{ verticalAlign: "middle", marginRight: 5, color: "var(--blue)" }} />
                          {isNegOpen ? "Hide negotiation copilot" : "Negotiation copilot"}
                        </button>
                      </div>

                      {isNegOpen && (
                        <div className="outreach-box" style={{ gridColumn: "1 / -1" }}>
                          <div className="outreach-box-head" style={{ flexWrap: "wrap" }}>
                            <span>Negotiation strategy & counter-offer script</span>
                            <div className="memory-filter-tabs" style={{ marginBottom: 0 }}>
                              {(
                                [
                                  ["base", "Base salary"],
                                  ["equity", "Equity"],
                                  ["signing", "Sign-on bonus"],
                                  ["scope", "Role scope"],
                                ] as const
                              ).map(([key, text]) => (
                                <button
                                  key={key}
                                  type="button"
                                  className={negPriority === key ? "active" : ""}
                                  onClick={() => setNegPriority(key)}
                                >
                                  {text}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                            <input
                              value={competingContext}
                              onChange={(e) => setCompetingContext(e.target.value)}
                              placeholder="Optional context (e.g., final round at another team, relocation cost…)"
                              aria-label="Competing offer or negotiation context"
                              style={{
                                flex: "1 1 220px",
                                minWidth: 0,
                                height: 34,
                                border: "1px solid var(--input-border)",
                                borderRadius: 7,
                                padding: "0 10px",
                                fontSize: 12,
                                background: "var(--input-bg)",
                                color: "var(--ink)",
                              }}
                            />
                            <button
                              type="button"
                              className="button button-primary"
                              style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                              disabled={negBusyId === o.id}
                              onClick={() => void generatePlaybook(o.id)}
                            >
                              {negBusyId === o.id ? (
                                <>
                                  <LoaderCircle className="spin" size={13} /> Drafting…
                                </>
                              ) : (
                                <>
                                  <Sparkles size={13} /> {playbook ? "Refresh playbook" : "Build counter-offer"}
                                </>
                              )}
                            </button>
                          </div>

                          {negError && (
                            <p className="form-error" role="alert" style={{ marginBottom: 8 }}>
                              {negError}
                            </p>
                          )}

                          {playbook && (
                            <div style={{ display: "grid", gap: 10, borderTop: "1px solid var(--border-glass)", paddingTop: 10 }}>
                              <div>
                                <b style={{ fontSize: 12, color: "var(--ink)", display: "block" }}>Recommended ask</b>
                                <p style={{ margin: "3px 0 0", fontSize: 13, color: "var(--blue)", fontWeight: 600 }}>
                                  {playbook.recommendedAsk}
                                </p>
                                <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--body)" }}>{playbook.strategySummary}</p>
                              </div>

                              {playbook.leveragePoints?.length > 0 && (
                                <div>
                                  <b style={{ fontSize: 12, color: "var(--ink)", display: "block", marginBottom: 4 }}>
                                    Your leverage proof
                                  </b>
                                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "var(--body)", display: "grid", gap: 3 }}>
                                    {playbook.leveragePoints.map((pt, idx) => (
                                      <li key={idx}>{pt}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              <div>
                                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                                  <b style={{ fontSize: 12, color: "var(--ink)" }}>Email draft</b>
                                  <button
                                    type="button"
                                    className="plain-close"
                                    onClick={() => void copyDraft(o.id, playbook.emailDraft)}
                                  >
                                    <Copy size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                                    {copiedId === o.id ? "Copied" : "Copy email"}
                                  </button>
                                </div>
                                <pre
                                  style={{
                                    background: "var(--input-bg)",
                                    border: "1px solid var(--border-glass)",
                                    borderRadius: 7,
                                    padding: 10,
                                  }}
                                >
                                  {playbook.emailDraft}
                                </pre>
                              </div>

                              {playbook.objectionResponses?.length > 0 && (
                                <div>
                                  <b style={{ fontSize: 12, color: "var(--ink)", display: "block", marginBottom: 4 }}>
                                    If they push back
                                  </b>
                                  <div style={{ display: "grid", gap: 6 }}>
                                    {playbook.objectionResponses.map((obj, idx) => (
                                      <div
                                        key={idx}
                                        style={{
                                          background: "var(--input-bg)",
                                          border: "1px solid var(--border-glass)",
                                          borderRadius: 7,
                                          padding: 8,
                                          fontSize: 12,
                                        }}
                                      >
                                        <b style={{ color: "var(--ink)", display: "block" }}>“{obj.objection}”</b>
                                        <span style={{ color: "var(--body)", display: "block", marginTop: 3 }}>{obj.reply}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              ) : (
                <div className="empty-panel compact">
                  <p>Log the terms when an offer arrives so decisions can be compared calmly and consistently.</p>
                </div>
              )}
            </section>
          </div>
          <section className="panel outcome-panel">
            <div className="panel-heading">
              <div>
                <h2>Search outcomes</h2>
                <p>Self-reported workflow outcomes. Results improve as you connect interviews and keep outcomes up to date.</p>
              </div>
              <Check size={16} />
            </div>
            <div className="outcome-funnel">
              <OutcomeStage title="Roles tracked" value={data.outcomes.applications} />
              <OutcomeStage title="Interview records" value={data.outcomes.interviews} />
              <OutcomeStage title="Offers logged" value={data.outcomes.offers} />
              <OutcomeStage title="Accepted" value={data.outcomes.accepted} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Kpi({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="insight-kpi">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}

function OutcomeStage({ title, value }: { title: string; value: number }) {
  return (
    <div>
      <b>{value}</b>
      <span>{title}</span>
    </div>
  );
}
