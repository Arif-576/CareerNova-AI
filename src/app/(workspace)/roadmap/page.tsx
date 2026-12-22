import { CoachTool } from "@/components/feature-tools";
import { RoadmapJourneySection } from "@/components/roadmap-journey-section";

export default function RoadmapPage() {
  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          CAREERNOVA <span>›</span> MY ROADMAP
        </div>
      </header>
      <div style={{ marginTop: 18 }}>
        <RoadmapJourneySection />
      </div>
      <CoachTool mode="roadmap" />
    </div>
  );
}
