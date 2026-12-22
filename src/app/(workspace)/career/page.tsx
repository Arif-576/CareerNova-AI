"use client";

import { useEffect, useState } from "react";
import { Compass, Map, Sparkles, Target } from "lucide-react";
import { CoachTool } from "@/components/feature-tools";
import { RoadmapJourneySection } from "@/components/roadmap-journey-section";

type CareerTab = "coach" | "analysis" | "matches" | "roadmap";

const TABS: { id: CareerTab; label: string; desc: string; icon: typeof Sparkles }[] = [
  { id: "coach", label: "Ask Nova AI", desc: "Instant next move grounded in all 7 career signals", icon: Sparkles },
  { id: "analysis", label: "Career Snapshot", desc: "Readiness score, skill strengths & gaps", icon: Compass },
  { id: "matches", label: "Role Matches", desc: "Roles tailored to your experience & skills", icon: Target },
  { id: "roadmap", label: "90-Day Roadmap", desc: "Week-by-week hiring milestones", icon: Map },
];

export default function CareerPage() {
  const [tab, setTab] = useState<CareerTab>("coach");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param === "analysis" || param === "matches" || param === "roadmap" || param === "coach") {
      setTab(param);
    }
  }, []);

  function selectTab(next: CareerTab) {
    setTab(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          CAREERNOVA <span>›</span> ASK NOVA AI
        </div>
      </header>

      <div className="unified-tab-strip" role="tablist" aria-label="Nova Career Modes">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`unified-tab-btn ${active ? "active" : ""}`}
              onClick={() => selectTab(item.id)}
            >
              <Icon size={15} />
              <div>
                <b>{item.label}</b>
                <small>{item.desc}</small>
              </div>
            </button>
          );
        })}
      </div>

      {tab === "roadmap" && (
        <div style={{ marginTop: 14 }}>
          <RoadmapJourneySection />
        </div>
      )}

      <CoachTool key={tab} mode={tab} />
    </div>
  );
}
