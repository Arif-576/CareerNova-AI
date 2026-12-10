"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock3, LoaderCircle, Sparkles, TrendingUp } from "lucide-react";

type Mission = {
  id: string;
  title: string;
  rationale: string;
  action_href: string;
  estimated_minutes: number;
  status: "pending" | "completed" | "skipped";
};

type Report = {
  weekStart: string;
  weekEnd: string;
  summary: string;
  rolesAdded: number;
  stageChanges: number;
  fitReviews: number;
  copilotDrafts: number;
  missionsCompleted: number;
  actionsLogged: number;
  previousWeekActions: number;
  interviews: number;
  offers: number;
};

export function DailyLoop() {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [m, r] = await Promise.all([fetch("/api/missions"), fetch("/api/weekly-report")]);
      const [md, rd] = await Promise.all([m.json(), r.json()]);
      if (!m.ok) throw Error(md.error);
      if (!r.ok) throw Error(rd.error);
      setMissions(Array.isArray(md.missions) ? md.missions : []);
      setReport(rd.report);
    } catch {
      setError("We couldn’t load your progress. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function update(mission: Mission, status: "completed" | "skipped") {
    setBusy(mission.id);
    setError("");
    try {
      const r = await fetch("/api/missions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: mission.id, status }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      setMissions((ms) => ms.map((m) => (m.id === mission.id ? d.mission : m)));
      if (status === "completed") {
        setCelebrate(`Mission logged: "${mission.title}"`);
        setTimeout(() => setCelebrate(""), 3200);
        const wr = await fetch("/api/weekly-report");
        const wd = await wr.json();
        if (wr.ok) setReport(wd.report);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update mission");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="daily-loop">
      <div className="daily-panel">
        <div className="daily-heading">
          <div>
            <div className="eyebrow">
              <Sparkles size={12} /> TODAY’S JOB-SEARCH MISSIONS
            </div>
            <h2>Small moves. Real momentum.</h2>
          </div>
          <span className="mission-count">
            {missions.filter((m) => m.status === "completed").length}/{missions.length} complete
          </span>
        </div>

        {celebrate && (
          <div className="celebration-toast" role="status">
            <Sparkles size={15} /> {celebrate}
          </div>
        )}

        {loading ? (
          <div className="daily-loading">
            <LoaderCircle className="spin" size={15} /> Finding your next moves…
          </div>
        ) : (
          <div className="mission-list">
            {missions.map((m) => (
              <article className={`mission-row ${m.status}`} key={m.id}>
                <button
                  aria-label={`${m.status === "completed" ? "Mark incomplete" : "Complete"}: ${m.title}`}
                  className={`mission-check ${m.status === "completed" ? "done" : ""}`}
                  onClick={() => void update(m, m.status === "completed" ? "skipped" : "completed")}
                  disabled={busy === m.id}
                >
                  {busy === m.id ? <LoaderCircle className="spin" size={13} /> : m.status === "completed" ? <Check size={13} /> : null}
                </button>
                <div className="mission-content">
                  <b>{m.title}</b>
                  <p>{m.rationale}</p>
                  <span>
                    <Clock3 size={11} />
                    {m.estimated_minutes} min
                  </span>
                </div>
                <Link href={m.action_href} className="mission-open" aria-label={`Open ${m.title}`}>
                  <ArrowRight size={14} />
                </Link>
              </article>
            ))}
            {!missions.length && <p className="daily-loading">No missions today. Add a target role to start your daily loop.</p>}
          </div>
        )}

        {error && (
          <div>
            <p className="form-error" role="alert">
              {error}
            </p>
            <button className="button button-secondary" onClick={load} disabled={loading}>
              Try again
            </button>
          </div>
        )}
      </div>

      <div className="weekly-panel">
        <div className="weekly-top">
          <span className="weekly-icon">
            <TrendingUp size={16} />
          </span>
          <span className="eyebrow">WEEKLY SEARCH PULSE</span>
        </div>
        {report && (
          <>
            <h3>{report.summary}</h3>
            <div className="weekly-stats">
              <Stat value={report.rolesAdded} label="roles added" />
              <Stat value={report.stageChanges} label="stage moves" />
              <Stat value={report.fitReviews} label="fit reviews" />
              <Stat value={report.missionsCompleted} label="missions done" />
            </div>
            <div className="weekly-compare">
              {report.actionsLogged === 0
                ? "Start your first action today."
                : `${report.actionsLogged} actions logged this week · ${report.previousWeekActions} last week`}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <b>{value}</b>
      <span>{label}</span>
    </div>
  );
}
