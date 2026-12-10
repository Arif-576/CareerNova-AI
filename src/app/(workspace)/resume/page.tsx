import Link from "next/link";
import { FileText, Mic2 } from "lucide-react";
import { ResumeTool } from "@/components/feature-tools";

export default function ResumePage() {
  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          CAREERNOVA <span>›</span> INTERVIEW &amp; RESUME
        </div>
      </header>

      <div className="prep-switcher" role="navigation" aria-label="Interview and Resume Prep">
        <Link href="/interview" className="prep-switch-btn">
          <Mic2 size={15} /> Interview Practice
        </Link>
        <Link href="/resume" className="prep-switch-btn active" aria-current="page">
          <FileText size={15} /> Tailor Resume
        </Link>
      </div>

      <ResumeTool />
    </div>
  );
}
