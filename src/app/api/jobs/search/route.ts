import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { CURATED_JOBS, scoreJobAgainstProfile, type JobListing } from "@/lib/job-matcher";
import { logApiFailure } from "@/lib/server-error";
import { supabaseAdmin } from "@/lib/supabase-server";

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") || "").trim();
    const remoteOnly = searchParams.get("remote") === "1" || searchParams.get("remote") === "true";

    const db = supabaseAdmin();
    const [profileRes, resumeRes, memRes] = await Promise.all([
      db.from("profiles").select("current_role,dream_career,skills").eq("user_id", userId).maybeSingle(),
      db.from("resume_reviews").select("target_role,report").eq("user_id", userId).order("created_at", { ascending: false }).limit(1),
      db.from("career_memories").select("title,detail").eq("user_id", userId).order("updated_at", { ascending: false }).limit(10),
    ]);

    const profile = profileRes.data;
    const skills = Array.isArray(profile?.skills) ? profile.skills.map(String) : [];
    const latestResume = resumeRes.data?.[0]?.report;
    const resumeText = latestResume
      ? `${latestResume.summary || ""} ${(latestResume.strengths || []).join(" ")} ${(latestResume.keywords || []).join(" ")}`
      : "";
    const memoryText = (memRes.data || []).map((m: any) => `${m.title || ""} ${m.detail || ""}`).join(" ");

    let liveJobs: JobListing[] = [];
    let source: "live+curated" | "curated" = "curated";

    try {
      const apiUrl = new URL("https://remotive.com/api/remote-jobs");
      apiUrl.searchParams.set("limit", "18");
      if (q) apiUrl.searchParams.set("search", q);
      const res = await fetch(apiUrl.toString(), {
        signal: AbortSignal.timeout(3000),
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (Array.isArray(data?.jobs)) {
          source = "live+curated";
          liveJobs = data.jobs.slice(0, 18).map((j: any) => ({
            id: `remotive-${j.id}`,
            title: String(j.title || "Remote Role"),
            company: String(j.company_name || "Remote Company"),
            location: String(j.candidate_required_location || "Remote · Worldwide"),
            remote: true,
            url: String(j.url || "https://remotive.com"),
            tags: Array.isArray(j.tags) && j.tags.length ? j.tags.slice(0, 6).map(String) : [String(j.category || "Remote")],
            description: String(j.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 260),
            postedAt: j.publication_date ? String(j.publication_date).slice(0, 10) : undefined,
          }));
        }
      }
    } catch {
      // Offline / sandbox fallback to curated catalog seamlessly
    }

    const combined = [...liveJobs, ...CURATED_JOBS];
    const seen = new Set<string>();
    const deduped = combined.filter((job) => {
      const key = `${job.title.toLowerCase()}::${job.company.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const qLow = q.toLowerCase();
    const filtered = deduped.filter((job) => {
      if (remoteOnly && !job.remote) return false;
      if (!qLow) return true;
      return `${job.title} ${job.company} ${job.location} ${job.tags.join(" ")} ${job.description}`
        .toLowerCase()
        .includes(qLow);
    });

    const scored = filtered
      .map((job) =>
        scoreJobAgainstProfile(job, {
          skills,
          dreamCareer: profile?.dream_career || "",
          currentRole: profile?.current_role || "",
          resumeText,
          memoryText,
        }),
      )
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 24);

    return NextResponse.json({ jobs: scored, source });
  } catch (e) {
    const requestId = logApiFailure("/api/jobs/search", e);
    return NextResponse.json({ error: "Could not search jobs right now.", requestId }, { status: 500 });
  }
}
