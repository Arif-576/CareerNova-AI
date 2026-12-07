"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Compass,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LoaderCircle,
  Map,
  Mic2,
  Plus,
  Search,
  Settings,
  Sparkles,
  Target,
  Trophy,
  Users,
} from "lucide-react";

type PaletteItem = {
  id: string;
  group: "Pages" | "Quick actions" | "Saved records";
  title: string;
  subtitle: string;
  meta?: string;
  href?: string;
  icon: typeof Search;
  keywords: string;
};

const ROUTE_ITEMS: PaletteItem[] = [
  { id: "nav-dashboard", group: "Pages", title: "Overview dashboard", subtitle: "Daily plan, metrics, goals, and career paths", href: "/dashboard", icon: LayoutDashboard, keywords: "home overview metrics goals" },
  { id: "nav-apps", group: "Pages", title: "Job search pipeline", subtitle: "Track roles, board view, fit reviews, and follow-ups", href: "/applications", icon: BriefcaseBusiness, keywords: "jobs applications tracker kanban board" },
  { id: "nav-insights", group: "Pages", title: "Search analytics", subtitle: "30-day activity chart, stage funnel, and skill gaps", href: "/insights", icon: BarChart3, keywords: "analytics charts activity metrics" },
  { id: "nav-interview", group: "Pages", title: "Interview simulator", subtitle: "Timed practice rounds, STAR scoring, and follow-ups", href: "/interview", icon: Mic2, keywords: "interview practice simulator star timer" },
  { id: "nav-int-intel", group: "Pages", title: "Interview intelligence", subtitle: "Practice trends, outcomes, and feedback loop", href: "/interview-intelligence", icon: Mic2, keywords: "outcomes trend feedback interview history" },
  { id: "nav-network", group: "Pages", title: "Network & referral CRM", subtitle: "Contacts, follow-ups, referrals, and outreach drafts", href: "/network", icon: Users, keywords: "contacts referrals networking crm outreach" },
  { id: "nav-outcomes", group: "Pages", title: "Offers & outcomes", subtitle: "Compare offers, compensation terms, and deadlines", href: "/outcomes", icon: Trophy, keywords: "offers salary equity negotiation outcomes" },
  { id: "nav-memory", group: "Pages", title: "Career memory", subtitle: "Searchable accomplishments, stories, and evidence", href: "/career-os", icon: HeartPulse, keywords: "memory stories evidence accomplishments career os" },
  { id: "nav-career", group: "Pages", title: "Career explorer", subtitle: "AI career snapshot and role alignment matches", href: "/career", icon: Compass, keywords: "career analysis explorer matches" },
  { id: "nav-roadmap", group: "Pages", title: "My roadmap", subtitle: "Sequenced 30-day to 1-year career plan", href: "/roadmap", icon: Map, keywords: "roadmap milestones plan" },
  { id: "nav-resume", group: "Pages", title: "Resume studio", subtitle: "ATS, readability, and bullet rewrite suggestions", href: "/resume", icon: FileText, keywords: "resume cv upload review" },
  { id: "nav-goals", group: "Pages", title: "Goals & progress", subtitle: "Create milestones and update goal completion", href: "/goals", icon: Target, keywords: "goals progress targets" },
  { id: "nav-learning", group: "Pages", title: "Learning library", subtitle: "Curated design, data, engineering, and product courses", href: "/learning", icon: BookOpen, keywords: "learning courses certificates" },
  { id: "nav-profile", group: "Pages", title: "Profile & settings", subtitle: "Target career, skills, experience, and account preferences", href: "/profile", icon: Settings, keywords: "profile settings preferences" },
];

const QUICK_ACTIONS: PaletteItem[] = [
  { id: "act-role", group: "Quick actions", title: "Add a new job role", subtitle: "Save a posting and score its fit against your profile", href: "/applications?add=1", icon: Plus, keywords: "new add job role application" },
  { id: "act-sim", group: "Quick actions", title: "Start timed interview simulation", subtitle: "Practice behavioral or technical answers with follow-ups", href: "/interview", icon: Mic2, keywords: "start interview simulation mock" },
  { id: "act-memory", group: "Quick actions", title: "Capture a career memory", subtitle: "Save an achievement or STAR story for reuse", href: "/career-os", icon: Plus, keywords: "add memory story achievement" },
  { id: "act-contact", group: "Quick actions", title: "Log a contact or referral", subtitle: "Add someone to your relationship pipeline", href: "/network", icon: Users, keywords: "add contact referral outreach" },
  { id: "act-goal", group: "Quick actions", title: "Set a career goal", subtitle: "Define a milestone and track weekly progress", href: "/goals", icon: Target, keywords: "new create goal" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<PaletteItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiAnswer, setAiAnswer] = useState<{ response: string; nextSteps?: string[] } | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      setAiAnswer(null);
      setAiError("");
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    let cancelled = false;

    async function loadWorkspaceRecords() {
      try {
        const [appsRes, osRes, goalsRes] = await Promise.all([
          fetch("/api/applications").catch(() => null),
          fetch("/api/career-os").catch(() => null),
          fetch("/api/goals").catch(() => null),
        ]);
        if (cancelled) return;
        const dynamicItems: PaletteItem[] = [];

        if (appsRes && appsRes.ok) {
          const appsData = await appsRes.json().catch(() => ({}));
          for (const a of (appsData.applications || []).slice(0, 12)) {
            dynamicItems.push({
              id: `app-${a.id}`,
              group: "Saved records",
              title: `${a.role_title} · ${a.company}`,
              subtitle: `Stage: ${a.status}${a.next_action ? ` · Next: ${a.next_action}` : ""}`,
              meta: a.score != null ? `${a.score} priority` : "Role",
              href: `/applications?focus=${a.id}`,
              icon: BriefcaseBusiness,
              keywords: `${a.company} ${a.role_title} ${a.status} ${a.notes || ""}`,
            });
          }
        }

        if (osRes && osRes.ok) {
          const osData = await osRes.json().catch(() => ({}));
          for (const m of (osData.memories || []).slice(0, 10)) {
            dynamicItems.push({
              id: `mem-${m.id}`,
              group: "Saved records",
              title: m.title,
              subtitle: (m.detail || "").slice(0, 96),
              meta: m.category,
              href: `/career-os?q=${encodeURIComponent(m.title)}`,
              icon: HeartPulse,
              keywords: `${m.title} ${m.detail || ""} ${m.category} ${m.evidence || ""}`,
            });
          }
          for (const c of (osData.contacts || []).slice(0, 10)) {
            dynamicItems.push({
              id: `contact-${c.id}`,
              group: "Saved records",
              title: c.full_name,
              subtitle: [c.role_title, c.company].filter(Boolean).join(" · ") || c.relationship,
              meta: c.referral_status !== "none" ? `Referral: ${c.referral_status}` : "Contact",
              href: "/network",
              icon: Users,
              keywords: `${c.full_name} ${c.company || ""} ${c.role_title || ""} ${c.relationship || ""}`,
            });
          }
        }

        if (goalsRes && goalsRes.ok) {
          const goalsData = await goalsRes.json().catch(() => ({}));
          for (const g of (goalsData.goals || []).slice(0, 8)) {
            dynamicItems.push({
              id: `goal-${g.id}`,
              group: "Saved records",
              title: g.title,
              subtitle: `${g.category} · ${g.progress ?? 0}% complete`,
              meta: "Goal",
              href: "/goals",
              icon: Target,
              keywords: `${g.title} ${g.category}`,
            });
          }
        }

        if (!cancelled) setRecords(dynamicItems);
      } catch {
        // Ignore silent fetch failures inside command palette
      }
    }

    void loadWorkspaceRecords();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...QUICK_ACTIONS, ...records, ...ROUTE_ITEMS];
    if (!q) return [...QUICK_ACTIONS.slice(0, 4), ...records.slice(0, 4), ...ROUTE_ITEMS.slice(0, 6)];
    return all.filter((item) =>
      `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase().includes(q),
    );
  }, [query, records]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, filtered.length]);

  async function askNova(promptText: string) {
    const clean = promptText.trim();
    if (clean.length < 2) return;
    setAiBusy(true);
    setAiError("");
    setAiAnswer(null);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "coach", tone: "coach", input: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Nova could not respond right now.");
      setAiAnswer(data.result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Could not reach Nova AI.");
    } finally {
      setAiBusy(false);
    }
  }

  function selectItem(item: PaletteItem) {
    if (item.href) {
      onClose();
      router.push(item.href);
    }
  }

  if (!open) return null;

  const grouped: Record<PaletteItem["group"], PaletteItem[]> = {
    "Quick actions": filtered.filter((i) => i.group === "Quick actions"),
    "Saved records": filtered.filter((i) => i.group === "Saved records"),
    Pages: filtered.filter((i) => i.group === "Pages"),
  };

  let flatCursor = 0;

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="AI Command Palette"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          onClose();
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
        } else if (e.key === "Enter" && !e.shiftKey) {
          if (filtered[activeIndex]) {
            e.preventDefault();
            selectItem(filtered[activeIndex]);
          } else if (query.trim().length >= 2) {
            e.preventDefault();
            void askNova(query);
          }
        }
      }}
    >
      <div className="cmdk-dialog">
        <div className="cmdk-input-row">
          <Search size={18} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a page, search roles or memories, or ask Nova AI…"
            aria-label="Command palette search"
          />
          {query.trim().length >= 2 && (
            <button
              type="button"
              className="cmdk-close"
              onClick={() => void askNova(query)}
              disabled={aiBusy}
            >
              {aiBusy ? "Asking…" : "Ask Nova AI"}
            </button>
          )}
          <button type="button" className="cmdk-close" onClick={onClose} aria-label="Close palette">
            Esc
          </button>
        </div>

        <div className="cmdk-body">
          {query.trim().length >= 2 && (
            <div className="cmdk-group">
              <div className="cmdk-group-title">Nova AI assistant</div>
              <button
                type="button"
                className="cmdk-item"
                onClick={() => void askNova(query)}
                disabled={aiBusy}
              >
                {aiBusy ? <LoaderCircle className="spin" size={16} /> : <Sparkles size={16} />}
                <div className="cmdk-item-text">
                  <b>Ask Nova: “{query.trim()}”</b>
                  <small>Get immediate career coaching grounded in your profile</small>
                </div>
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          {aiError && (
            <div className="cmdk-ai-box" role="alert">
              <h3>Nova AI unavailable</h3>
              <p>{aiError}</p>
            </div>
          )}

          {aiAnswer && (
            <div className="cmdk-ai-box">
              <h3>Nova guidance</h3>
              <p>{aiAnswer.response}</p>
              {Array.isArray(aiAnswer.nextSteps) && aiAnswer.nextSteps.length > 0 && (
                <ul className="cmdk-ai-steps">
                  {aiAnswer.nextSteps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {(["Quick actions", "Saved records", "Pages"] as const).map((groupName) => {
            const list = grouped[groupName];
            if (!list.length) return null;
            return (
              <div className="cmdk-group" key={groupName}>
                <div className="cmdk-group-title">{groupName}</div>
                {list.map((item) => {
                  const idx = flatCursor++;
                  const Icon = item.icon;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className={`cmdk-item ${idx === activeIndex ? "active" : ""}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                    >
                      <Icon size={16} />
                      <div className="cmdk-item-text">
                        <b>{item.title}</b>
                        <small>{item.subtitle}</small>
                      </div>
                      {item.meta && <span className="cmdk-item-meta">{item.meta}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}

          {!filtered.length && query.trim().length < 2 && (
            <div className="notif-empty">Type to search workspace pages, roles, contacts, or ask Nova AI.</div>
          )}
        </div>

        <div className="cmdk-foot">
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
          <span>⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
