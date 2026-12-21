"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, LoaderCircle, Target, TrendingUp } from "lucide-react";
import { SkillBundleCard } from "@/components/visual-progression";
import { buildSkillBundle } from "@/lib/mentor-context";

type Insights = {
  stages: Record<string, number>;
  opportunities: {
    id: string;
    company: string;
    role_title: string;
    status: string;
    score: number | null;
    components: any;
    fit_report: any;
  }[];
  skillGaps: { requirement: string; count: number; roles: string[] }[];
  activity: { date: string; count: number }[];
  totals: { roles: number; scored: number; interviews: number; offers: number; actions30d: number };
};

const names: Record<string, string> = {
  researching: "Researching",
  ready: "Ready",
  applied: "Applied",
  interview: "Interviewing",
  offer: "Offers",
  rejected: "Closed",
  withdrawn: "Withdrawn",
};

export function SearchInsights() {
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState("");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [selectedGapIdx, setSelectedGapIdx] = useState(0);

  const load = () => {
    setError("");
    setData(null);
    fetch("/api/insights")
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw Error(d.error || "Could not load analytics.");
        setData(d);
      })
      .catch(() => setError("We couldn’t load your analytics. Check your connection and try again."));
  };

  useEffect(() => {
    load();
  }, []);

  const maxActivity = useMemo(() => Math.max(1, ...(data?.activity || []).map((x) => x.count)), [data]);

  const chartModel = useMemo(() => {
    const pts = data?.activity || [];
    if (!pts.length) return { line: "", area: "", coords: [] as { x: number; y: number; date: string; count: number }[] };
    const W = 520;
    const H = 150;
    const padX = 10;
    const padY = 14;
    const innerW = W - padX * 2;
    const innerH = H - padY * 2;
    const coords = pts.map((d, i) => {
      const x = pts.length === 1 ? W / 2 : padX + (i / (pts.length - 1)) * innerW;
      const y = padY + innerH - (d.count / maxActivity) * innerH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), date: d.date, count: d.count };
    });
    const line = coords.map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
    const area = `${line} L ${coords[coords.length - 1].x} ${H - padY} L ${coords[0].x} ${H - padY} Z`;
    return { line, area, coords, W, H, padY };
  }, [data?.activity, maxActivity]);

  if (error) {
    return (
      <div className="page-wrap">
        <div className="empty-panel">
          <p className="form-error" role="alert">
            {error}
          </p>
          <button className="button button-secondary" onClick={load}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="loading-state" role="status">
        <LoaderCircle className="spin" /> Loading your search analytics…
      </div>
    );
  }

  const stages = Object.entries(data.stages).filter(([k]) => k !== "withdrawn");
  const activePoint = hoverIdx !== null ? chartModel.coords[hoverIdx] : null;

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <span>›</span> SEARCH ANALYTICS
        </div>
      </header>

      <section className="tool-intro insights-intro">
        <div className="tool-icon">
          <BarChart3 size={20} />
        </div>
        <div className="eyebrow">YOUR JOB-SEARCH SYSTEM</div>
        <h1>Measure progress you can act on.</h1>
        <p>These are workflow signals—not predictions of whether a company will hire you.</p>
      </section>

      <div className="insight-kpis">
        <Kpi icon={<Target size={15} />} label="Roles in your pipeline" value={data.totals.roles} />
        <Kpi icon={<BarChart3 size={15} />} label="Evidence reviews" value={data.totals.scored} />
        <Kpi icon={<TrendingUp size={15} />} label="Interview stages" value={data.totals.interviews} />
        <Kpi icon={<Target size={15} />} label="Actions · 30 days" value={data.totals.actions30d} />
      </div>

      <div className="insight-layout">
        <section className="panel insight-card">
          <div className="panel-heading">
            <div>
              <h2>Application stages</h2>
              <p>Where your saved roles sit across the funnel.</p>
            </div>
            <Link href="/applications" className="quiet-link">
              Update roles <ArrowRight size={13} />
            </Link>
          </div>
          <div className="funnel-list">
            {stages.map(([stage, count]) => {
              const pct = data.totals.roles ? Math.round((count / data.totals.roles) * 100) : 0;
              return (
                <div className="funnel-row" key={stage}>
                  <span>{names[stage] || stage}</span>
                  <div className="funnel-track">
                    <i style={{ width: `${data.totals.roles ? Math.max(pct, count ? 5 : 0) : 0}%` }} />
                  </div>
                  <b>
                    {count} ({pct}%)
                  </b>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel insight-card">
          <div className="panel-heading">
            <div>
              <h2>Opportunity queue</h2>
              <p>Transparent priority score, not a hiring forecast.</p>
            </div>
            <Link href="/applications" className="quiet-link">
              Open search <ArrowRight size={13} />
            </Link>
          </div>
          {data.opportunities.length ? (
            data.opportunities.slice(0, 5).map((o, i) => (
              <article className="opp-row" key={o.id}>
                <span className="opp-rank">0{i + 1}</span>
                <div className="opp-copy">
                  <b>{o.role_title}</b>
                  <small>
                    {o.company} · {names[o.status] || o.status}
                  </small>
                </div>
                <strong>{o.score === null ? "—" : o.score}</strong>
              </article>
            ))
          ) : (
            <div className="empty-panel compact">
              <p>Add a role and review its evidence to create your opportunity queue.</p>
              <Link className="quiet-link" href="/applications">
                Add a role <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>

        <section className="panel insight-card gap-card">
          <div className="panel-heading">
            <div>
              <h2>Repeated skill gaps</h2>
              <p>Tap any skill gap to launch its auto-picked video, course &amp; project</p>
            </div>
            <Link href="/roadmap" className="quiet-link">
              Journey map <ArrowRight size={13} />
            </Link>
          </div>
          {data.skillGaps.length ? (
            <>
              <div>
                {data.skillGaps.map((g, idx) => (
                  <button
                    type="button"
                    className={`gap-bar-row gap-bar-btn ${selectedGapIdx === idx ? "active" : ""}`}
                    key={g.requirement}
                    onClick={() => setSelectedGapIdx(idx)}
                  >
                    <div style={{ textAlign: "left" }}>
                      <b>{g.requirement}</b>
                      <small>
                        {g.count} {g.count === 1 ? "role" : "roles"} · {g.roles.slice(0, 3).join(", ")}
                      </small>
                    </div>
                    <div className="gap-track">
                      <i style={{ width: `${Math.max(12, (g.count / Math.max(...data.skillGaps.map((x) => x.count))) * 100)}%` }} />
                    </div>
                  </button>
                ))}
              </div>
              {data.skillGaps[selectedGapIdx] && (
                <div style={{ marginTop: 12 }}>
                  <SkillBundleCard
                    bundle={buildSkillBundle(data.skillGaps[selectedGapIdx].requirement, "Target Role", {
                      impactedRolesCount: data.skillGaps[selectedGapIdx].count,
                    })}
                    compact
                  />
                </div>
              )}
            </>
          ) : (
            <div className="empty-panel compact">
              <p>Review job descriptions to see recurring requirements and skills to build.</p>
              <Link className="quiet-link" href="/applications">
                Review role fit <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>

        <section className="panel insight-card activity-card">
          <div className="panel-heading">
            <div>
              <h2>Recent job-search activity</h2>
              <p>
                {activePoint
                  ? `${activePoint.date}: ${activePoint.count} ${activePoint.count === 1 ? "action" : "actions"}`
                  : "Saved actions during the last 30 days."}
              </p>
            </div>
            <span className="activity-range">30 DAYS</span>
          </div>
          <div className="svg-chart-wrap">
            <svg
              className="svg-chart"
              viewBox="0 0 520 150"
              role="img"
              aria-label="30-day job search activity line and area chart"
              onMouseLeave={() => setHoverIdx(null)}
            >
              <defs>
                <linearGradient id="activityArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((frac) => {
                const y = 14 + (150 - 28) * frac;
                return <line key={frac} x1="10" y1={y} x2="510" y2={y} stroke="var(--border-glass)" strokeDasharray="3 3" />;
              })}
              {chartModel.area && <path d={chartModel.area} fill="url(#activityArea)" />}
              {chartModel.line && (
                <path d={chartModel.line} fill="none" stroke="var(--blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              )}
              {chartModel.coords.map((pt, i) => (
                <g key={pt.date} onMouseEnter={() => setHoverIdx(i)}>
                  <rect x={pt.x - 7} y="0" width="14" height="150" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoverIdx === i ? 5 : pt.count > 0 ? 3 : 0}
                    fill={hoverIdx === i ? "var(--purple)" : "var(--blue)"}
                    stroke="var(--ring-center)"
                    strokeWidth="1.5"
                  />
                </g>
              ))}
            </svg>
          </div>
          <div className="activity-foot">
            <span>{data.activity[0]?.date}</span>
            <span>Peak: {maxActivity} / day</span>
            <span>Today</span>
          </div>
        </section>
      </div>

      <p className="score-method">
        Opportunity priority weights saved role-fit evidence (60%), assessment readiness (20%), recent updates (10%), and a recorded next action (10%). An unreviewed role is left unscored. This score organizes your work; it does not estimate hiring odds.
      </p>
    </div>
  );
}

function Kpi({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="insight-kpi">
      <span>
        {icon}
        {label}
      </span>
      <b>{value}</b>
    </div>
  );
}
