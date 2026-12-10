import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { careerSystem, generateCareerJson } from "@/lib/ai";
import { logApiFailure } from "@/lib/server-error";
import { recordProductEvent } from "@/lib/product-events";
import { supabaseAdmin } from "@/lib/supabase-server";

export const runtime = "nodejs";

const KNOWN_SKILLS = [
  "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "SQL", "PostgreSQL",
  "Figma", "UX Research", "Product Strategy", "Design Systems", "Prototyping", "A/B Testing",
  "Data Analysis", "Tableau", "Excel", "Machine Learning", "AWS", "Docker", "Kubernetes",
  "GraphQL", "REST APIs", "Tailwind CSS", "Go", "Java", "C++", "Product Management",
  "Roadmapping", "User Interviews", "Growth", "Analytics", "Leadership", "Stakeholder Management",
];

function heuristicExtract(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const firstLine = lines.find((l) => l.length >= 2 && l.length <= 52 && !/@|http|resume|curriculum/i.test(l)) || "";
  const name = firstLine.replace(/[^a-zA-Z\s.'-]/g, "").trim().slice(0, 80);

  const skills = KNOWN_SKILLS.filter((skill) =>
    new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text),
  ).slice(0, 15);

  const expMatch = text.match(/(\d+\+?\s*years?(?:\s+of\s+experience)?)/i);
  const experience = expMatch ? expMatch[1] : "";

  const roleLine =
    lines.find((l, idx) => idx > 0 && idx <= 6 && /engineer|designer|manager|analyst|developer|lead|director|specialist|consultant|founder|scientist/i.test(l) && l.length <= 90) ||
    text.match(/(?:i am|working as|currently|as a|i'm a)\s+(?:an?\s+)?([a-zA-Z\s]{3,48}?(?:engineer|designer|manager|analyst|developer|lead|consultant|student|founder))/i)?.[1]?.trim() ||
    "";

  const dreamMatch = text.match(/(?:want to be|aiming for|targeting|become|looking for|dream(?:ing)? (?:of|to be)|goal is)\s+(?:an?\s+)?([a-zA-Z0-9\s/+-]{3,65})/i)?.[1]?.trim() || "";

  const bulletLines = lines
    .filter((l) => /^[-•*]/.test(l) || (/\d+%|\$\d+|increased|reduced|launched|built|led|improved/i.test(l) && l.length >= 28 && l.length <= 240))
    .slice(0, 4);

  const memories = bulletLines.map((line) => {
    const clean = line.replace(/^[-•*\s]+/, "").trim();
    return {
      category: "achievement" as const,
      title: clean.slice(0, 72) + (clean.length > 72 ? "…" : ""),
      detail: clean,
      evidence: "Extracted from onboarding input",
    };
  });

  const nameMatch = text.match(/(?:my name is|i am|i'm)\s+([A-Z][a-zA-Z.'-]+(?:\s+[A-Z][a-zA-Z.'-]+)?)/i)?.[1]?.trim();

  return {
    name: nameMatch || name,
    country: "",
    education: /master|mba|m\.s\./i.test(text)
      ? "Master’s degree"
      : /bachelor|b\.s\.|b\.a\.|b\.tech/i.test(text)
        ? "Bachelor’s degree"
        : "",
    currentRole: roleLine,
    experience,
    dreamCareer: dreamMatch || (roleLine ? `Senior ${roleLine}`.slice(0, 100) : ""),
    skills,
    interests: [] as string[],
    memories,
  };
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const contentType = req.headers.get("content-type") || "";
    let file: File | null = null;
    let pastedText = "";

    if (contentType.includes("application/json")) {
      const json = await req.json().catch(() => ({}));
      pastedText = String(json.text || "").trim();
    } else {
      const form = await req.formData();
      const maybeFile = form.get("file");
      file = maybeFile instanceof File ? maybeFile : null;
      pastedText = String(form.get("text") || "").trim();
    }

    let text = pastedText;
    if (file instanceof File && file.size > 0) {
      if (file.size > 4 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Resume must be 4 MB or smaller." },
          { status: 413 },
        );
      }
      const buf = Buffer.from(await file.arrayBuffer());
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        const pdf = (await import("pdf-parse")).default;
        text = (await pdf(buf)).text;
      } else if (file.type.startsWith("text/") || /\.(txt|md)$/i.test(file.name)) {
        text = buf.toString("utf8");
      } else {
        return NextResponse.json({ error: "Upload a PDF, TXT, or Markdown file." }, { status: 415 });
      }
    }

    text = text.replace(/\u0000/g, "").trim().slice(0, 18000);
    if (text.length < 20) {
      return NextResponse.json(
        { error: "Upload a resume or share a quick sentence about your background and target role." },
        { status: 422 },
      );
    }

    let extracted = heuristicExtract(text);

    const parsed = await generateCareerJson<Record<string, any>>({
      systemPrompt:
        careerSystem +
        " Extract structured profile context and concrete achievements from untrusted resume text. Never invent facts not present in the resume.",
      userPrompt: `Extract JSON {name:string, country:string, education:string, currentRole:string, experience:string, dreamCareer:string, skills:string[], interests:string[], memories:[{category:"achievement"|"story"|"strength", title:string, detail:string, evidence:string}]}. Keep memories to 3-5 verified items with real metrics if present. Resume:\n${text}`,
      temperature: 0.15,
      thinkingLevel: "low",
    });
    if (parsed && typeof parsed === "object") {
      extracted = {
        name: String(parsed.name || extracted.name || "").slice(0, 120),
        country: String(parsed.country || "").slice(0, 120),
        education: String(parsed.education || extracted.education || "").slice(0, 160),
        currentRole: String(parsed.currentRole || extracted.currentRole || "").slice(0, 160),
        experience: String(parsed.experience || extracted.experience || "").slice(0, 160),
        dreamCareer: String(parsed.dreamCareer || extracted.dreamCareer || "").slice(0, 160),
        skills: Array.isArray(parsed.skills) ? parsed.skills.map(String).slice(0, 20) : extracted.skills,
        interests: Array.isArray(parsed.interests) ? parsed.interests.map(String).slice(0, 12) : [],
        memories: Array.isArray(parsed.memories)
          ? parsed.memories
              .filter((m: any) => m?.title && m?.detail)
              .slice(0, 5)
              .map((m: any) => ({
                category: ["achievement", "story", "strength"].includes(m.category) ? m.category : "achievement",
                title: String(m.title).slice(0, 140),
                detail: String(m.detail).slice(0, 2000),
                evidence: String(m.evidence || "Extracted from resume").slice(0, 400),
              }))
          : extracted.memories,
      };
    }

    await recordProductEvent(supabaseAdmin(), userId, "feature_used", "/onboarding", "resume_auto_parse");
    return NextResponse.json({ extracted });
  } catch (e) {
    const requestId = logApiFailure("/api/onboarding/parse-resume", e);
    return NextResponse.json(
      { error: "Could not read that resume right now. Please try again or enter details manually.", requestId },
      { status: 500 },
    );
  }
}
