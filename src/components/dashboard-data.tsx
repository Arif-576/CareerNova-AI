"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronRight, Clock3, Sparkles, Target } from "lucide-react";
import { DailyLoop } from "@/components/daily-loop";
import { ReferralCard } from "@/components/referral-card";
import { ActivationChecklist, FeedbackCard, ProductTour } from "@/components/success-tools";

type Data = {
  profile: any;
  metrics: { title: string; score: number | null; delta: string; tone: string }[];
  tasks: { title: string; href: string; tag: string }[];
  goals: any[];
  matches: any[];
};

export function DashboardData() {
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        const x = await r.json().catch(() => ({}));
        if (!r.ok) throw Error(x.error || "Could not load your dashboard.");
        setD(x);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your dashboard."));
  }, []);

  if (error) {
    return (
      <div className="page-wrap">
        <header className="topbar" />
        <p className="form-error">We could not load your dashboard. Please try again.</p>
        <button className="button" onClick={() => location.reload()}>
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
  const avg = d.goals.length ? Math.round(d.goals.reduce((n, g) => n + (g.progress || 0), 0) / d.goals.length) : null;
  const chartGoals = d.goals.slice(0, 4);

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          YOUR SPACE <ChevronRight size={13} /> OVERVIEW
        </div>
        <div className="top-actions">
          <Link className="icon-button" href="/profile" aria-label="Profile settings">
            ◌
          </Link>
          <div className="top-avatar">{name[0]?.toUpperCase()}</div>
        </div>
      </header>

      <section className="welcome-row">
        <div>
          <div className="eyebrow">YOUR CAREER, IN MOTION</div>
          <h1>Welcome back, {name}</h1>
          <p>A clear next step can change the shape of a week.</p>
        </div>
        <Link className="button button-primary" href="/career">
          <Sparkles size={15} /> Explore career options
        </Link>
      </section>

      <ProductTour />
      <ActivationChecklist />
      <DailyLoop />

      <div className="dash-grid metrics-grid">
        {d.metrics.map((m) => (
          <Metric key={m.title} {...m} />
        ))}
      </div>

      <div className="dash-grid main-grid">
        <section className="panel progress-panel">
          <div className="panel-heading">
            <div>
              <h2>Your goals</h2>
              <p>{d.goals.length ? "Progress you have chosen to track." : "Set a direction that matters to you."}</p>
            </div>
            <Link className="quiet-link" href="/goals">
              {d.goals.length ? "All goals" : "Create a goal"}
              <ArrowRight size={13} />
            </Link>
          </div>
          {d.goals.length ? (
            <>
              <div className="goal-summary">
                <b>{avg}%</b>
                <span>
                  average progress across {d.goals.length} active {d.goals.length === 1 ? "goal" : "goals"}
                </span>
              </div>

              {chartGoals.length >= 2 && (
                <div className="svg-chart-wrap" style={{ marginBottom: 12 }}>
                  <svg
                    viewBox="0 0 420 74"
                    style={{ width: "100%", height: 74, display: "block" }}
                    role="img"
                    aria-label="Goal completion distribution chart"
                  >
                    {chartGoals.map((g, idx) => {
                      const colW = 420 / chartGoals.length;
                      const barW = Math.min(54, colW - 22);
                      const x = idx * colW + (colW - barW) / 2;
                      const pct = Math.max(4, Math.min(100, Number(g.progress) || 0));
                      const barH = Math.round((pct / 100) * 44);
                      return (
                        <g key={g.id}>
                          <rect x={x} y={10} width={barW} height={44} rx="6" fill="#eff6ff" />
                          <rect x={x} y={10 + (44 - barH)} width={barW} height={barH} rx="6" fill="#2563eb" />
                          <text
                            x={x + barW / 2}
                            y={68}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="600"
                            fill="#475569"
                          >
                            Goal {idx + 1} ({pct}%)
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}

              {d.goals.slice(0, 3).map((g) => (
                <div className="dash-goal" key={g.id}>
                  <div>
                    <b>{g.title}</b>
                    <span>{g.category}</span>
                  </div>
                  <strong>{g.progress}%</strong>
                  <div className="goal-bar">
                    <i style={{ width: `${g.progress}%` }} />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="empty-panel">
              <div className="empty-mark">
                <Target size={18} />
              </div>
              <b>Your goals start here.</b>
              <p>Choose an outcome and Nova can help you find a first step.</p>
              <Link className="quiet-link" href="/goals">
                Set a career goal <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>

        <section className="panel tasks-panel">
          <div className="panel-heading">
            <div>
              <h2>Good next steps</h2>
              <p>Build your career workspace.</p>
            </div>
          </div>
          {d.tasks.length ? (
            d.tasks.map((t, i) => (
              <Link className="focus-task" href={t.href} key={t.href}>
                <span className="task-box">
                  <Clock3 size={15} />
                </span>
                <div className="focus-copy">
                  <b>{t.title}</b>
                  <div>
                    <span className="tag">{t.tag}</span>
                  </div>
                </div>
                <span className="task-index">0{i + 1}</span>
              </Link>
            ))
          ) : (
            <div className="empty-panel compact">
              <b>You’ve set up your career workspace.</b>
              <p>Choose an area to keep moving.</p>
            </div>
          )}
          <Link href="/roadmap" className="add-task">
            Open my roadmap <ArrowRight size={13} />
          </Link>
        </section>
      </div>

      <div className="dash-grid lower-grid">
        <section className="panel matches-panel">
          <div className="panel-heading">
            <div>
              <h2>Career paths</h2>
              <p>From your latest personalized career match.</p>
            </div>
            <Link className="quiet-link" href="/career">
              Explore paths <ArrowRight size={13} />
            </Link>
          </div>
          {d.matches.length ? (
            d.matches.slice(0, 3).map((m, i) => (
              <div className="match-row" key={m.title}>
                <div className="match-emoji">{["01", "02", "03"][i]}</div>
                <div className="match-meta">
                  <b>{m.title}</b>
                  <small>{m.description}</small>
                </div>
                <div className="match-score">
                  <b>{m.score}%</b>
                  <small>ALIGNMENT</small>
                </div>
                <ArrowUpRight size={15} />
              </div>
            ))
          ) : (
            <div className="empty-panel compact">
              <p>Your matches appear after you run the career match engine.</p>
              <Link className="quiet-link" href="/career">
                Find matching roles <ArrowRight size={13} />
              </Link>
            </div>
          )}
        </section>

        <aside className="coach-card">
          <div className="coach-top">
            <span className="coach-spark">
              <Sparkles size={15} />
            </span>
            <span>YOUR PERSONAL CAREER PARTNER</span>
          </div>
          <h3>A good plan starts with what matters to you.</h3>
          <p>Share what you’re aiming for and what feels stuck. Nova will help you choose a useful next move.</p>
          <Link className="button coach-button" href="/career">
            Talk it through <ArrowRight size={14} />
          </Link>
          <div className="coach-orbit" />
        </aside>
      </div>

      <ReferralCard />
      <FeedbackCard />
    </div>
  );
}

function Metric({ title, score, delta, tone }: { title: string; score: number | null; delta: string; tone: string }) {
  const val = score === null ? 0 : Math.max(0, Math.min(score, 100));
  return (
    <section className="panel metric-card">
      <div className="metric-head">
        <span>{title}</span>
        <ArrowUpRight size={14} />
      </div>
      <div className="metric-content">
        <div>
          <b>{score === null ? "—" : score}</b>
          <span>{score === null ? "" : "/100"}</span>
          <small>{delta}</small>
        </div>
        <div className={`metric-ring ${tone}`} style={{ "--progress": `${val}%` } as React.CSSProperties}>
          <span>{score === null ? "·" : `${score}%`}</span>
        </div>
      </div>
    </section>
  );
}
