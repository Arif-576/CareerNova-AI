"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  LoaderCircle,
  Map,
  MessageSquare,
  Mic,
  MicOff,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { CareerNovaLogo } from "@/components/careernova-logo";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/components/language-provider";
import { NovaAvatar } from "@/components/nova-avatar";
import { ThemeToggle } from "@/components/theme-provider";
import type { CourseThumbnailKey } from "@/lib/learning-catalog";
import { trackProductEvent } from "@/lib/analytics";

type ExtractedMemory = {
  category: "achievement" | "story" | "strength";
  title: string;
  detail: string;
  evidence: string;
};

type LaunchResult = {
  careerScore: number;
  recommendedJobs: { id: string; title: string; company: string; location: string; matchScore: number }[];
  recommendedSkills: string[];
  recommendedCourses: {
    id: string;
    title: string;
    path?: string;
    thumbnailKey?: CourseThumbnailKey;
    source: string;
    provider: string;
    duration: string;
    difficulty: string;
    learningOutcome: string;
    videoTitle: string;
    videoUrl: string;
    recommendedProject: string;
    type: string;
    url: string;
  }[];
  plan30Days: string[];
  roadmap90Days: { goal: string; milestones: { title: string; period: string }[] };
};

const NOVA_QUESTIONS = [
  { key: "name", prompt: "Hi! I'm Nova, your AI career mentor. What is your name?", placeholder: "e.g. Aarav Patel" },
  { key: "background", prompt: "Tell me in one sentence what you do today and your top 2–3 skills.", placeholder: "e.g. Frontend developer with React, TypeScript, and SQL (3 years)" },
  { key: "dreamCareer", prompt: "Awesome. What target role or career goal do you want to unlock next?", placeholder: "e.g. Senior Full-Stack AI Engineer (Remote)" },
] as const;

export default function Onboarding() {
  const router = useRouter();
  const { lang, t, speechLocale } = useLanguage();
  const [entryMode, setEntryMode] = useState<"resume" | "voice" | "chat">("resume");
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [importedSummary, setImportedSummary] = useState("");
  const [extractedMemories, setExtractedMemories] = useState<ExtractedMemory[]>([]);
  const [listening, setListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [chatStep, setChatStep] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [chatLog, setChatLog] = useState<{ role: "nova" | "user"; text: string }[]>([
    { role: "nova", text: NOVA_QUESTIONS[0].prompt },
  ]);
  const [launchResult, setLaunchResult] = useState<LaunchResult | null>(null);
  const [form, setForm] = useState({
    name: "",
    country: "",
    education: "",
    currentRole: "",
    experience: "",
    dreamCareer: "",
    skills: "",
    interests: "",
    weeklyHours: "5",
  });
  const [error, setError] = useState("");
  const recRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  async function extractFromText(rawText: string, sourceLabel: string) {
    if (rawText.trim().length < 20) {
      setError("Share one short sentence with your background and target role.");
      return;
    }
    setParsing(true);
    setError("");
    try {
      const res = await fetch("/api/onboarding/parse-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawText.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not analyze your intro.");
      const ext = data.extracted || {};
      setForm((prev) => ({
        ...prev,
        name: ext.name || prev.name,
        country: ext.country || prev.country,
        education: ext.education || prev.education,
        currentRole: ext.currentRole || prev.currentRole,
        experience: ext.experience || prev.experience,
        dreamCareer: ext.dreamCareer || prev.dreamCareer,
        skills: Array.isArray(ext.skills) && ext.skills.length ? ext.skills.join(", ") : prev.skills,
        interests: Array.isArray(ext.interests) && ext.interests.length ? ext.interests.join(", ") : prev.interests,
      }));
      const memories: ExtractedMemory[] = Array.isArray(ext.memories) ? ext.memories : [];
      setExtractedMemories(memories);
      setImportedSummary(`Auto-filled your profile from ${sourceLabel}. Review below or launch your Career OS immediately.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse your intro.");
    } finally {
      setParsing(false);
    }
  }

  async function handleResumeUpload(file: File | null) {
    if (!file) return;
    setParsing(true);
    setError("");
    setImportedSummary("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/onboarding/parse-resume", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not read that resume.");

      const ext = data.extracted || {};
      setForm((prev) => ({
        ...prev,
        name: ext.name || prev.name,
        country: ext.country || prev.country,
        education: ext.education || prev.education,
        currentRole: ext.currentRole || prev.currentRole,
        experience: ext.experience || prev.experience,
        dreamCareer: ext.dreamCareer || prev.dreamCareer,
        skills: Array.isArray(ext.skills) && ext.skills.length ? ext.skills.join(", ") : prev.skills,
        interests: Array.isArray(ext.interests) && ext.interests.length ? ext.interests.join(", ") : prev.interests,
      }));
      const memories: ExtractedMemory[] = Array.isArray(ext.memories) ? ext.memories : [];
      setExtractedMemories(memories);
      const skillsCount = Array.isArray(ext.skills) ? ext.skills.length : 0;
      setImportedSummary(
        `Extracted ${skillsCount} skill${skillsCount === 1 ? "" : "s"} and ${memories.length} proof point${memories.length === 1 ? "" : "s"} from ${file.name}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resume import failed.");
    } finally {
      setParsing(false);
    }
  }

  function toggleVoiceOnboard() {
    if (typeof window === "undefined") return;
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setError(t("voice.notSupported"));
      return;
    }
    setError("");
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = speechLocale;
    rec.onresult = (event: any) => {
      let piece = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) piece += event.results[i][0].transcript + " ";
      }
      if (piece.trim()) {
        setVoiceTranscript((prev) => `${prev ? `${prev.trim()} ` : ""}${piece.trim()}`);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  async function submitChatTurn(e: React.FormEvent) {
    e.preventDefault();
    const answer = chatInput.trim();
    if (!answer) return;
    setChatInput("");
    const nextLog = [...chatLog, { role: "user" as const, text: answer }];

    if (chatStep === 0) {
      setForm((prev) => ({ ...prev, name: answer.slice(0, 80) }));
      setChatLog([...nextLog, { role: "nova", text: NOVA_QUESTIONS[1].prompt }]);
      setChatStep(1);
    } else if (chatStep === 1) {
      setChatLog([...nextLog, { role: "nova", text: NOVA_QUESTIONS[2].prompt }]);
      setChatStep(2);
      await extractFromText(`My name is ${form.name}. ${answer}`, "Nova Chat");
    } else {
      const updatedForm = { ...form, dreamCareer: answer.slice(0, 160) };
      setForm(updatedForm);
      setChatLog([...nextLog, { role: "nova", text: "Perfect. Generating your Career Score, matched jobs, courses, and 90-day roadmap now…" }]);
      await launchCareerOS(updatedForm);
    }
  }

  async function launchCareerOS(overrideForm?: typeof form) {
    const active = overrideForm || form;
    if (!active.name.trim() || !active.dreamCareer.trim()) {
      setError("Please add your name and target career role to generate your Career OS.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/onboarding/launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: active.name.trim(),
          country: active.country.trim(),
          education: active.education.trim(),
          currentRole: active.currentRole.trim(),
          experience: active.experience.trim(),
          dreamCareer: active.dreamCareer.trim(),
          skills: active.skills.split(",").map((s) => s.trim()).filter(Boolean),
          interests: active.interests.split(",").map((s) => s.trim()).filter(Boolean),
          weeklyHours: Number(active.weeklyHours) || 5,
          lang,
          memories: extractedMemories.slice(0, 5),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not launch Career OS.");

      const referralCode = new URLSearchParams(location.search).get("ref");
      if (referralCode) {
        await fetch("/api/referrals/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: referralCode }),
        }).catch(() => {});
      }

      trackProductEvent("onboarding_step_completed", "/onboarding", "onboarding_launch", 3);
      setLaunchResult(d as LaunchResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="onboarding">
      <div style={{ width: "min(100%, 740px)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Link className="brand" href="/" aria-label="CareerNova AI Home">
            <CareerNovaLogo size={30} />
          </Link>
          <Link href="/" className="home-back-btn" aria-label="Home">
            <span aria-hidden="true">🏠</span>
            <span>Home</span>
          </Link>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ThemeToggle compact />
          <LanguageSwitcher compact />
        </div>
      </div>

      {launchResult ? (
        <section className="onboard-card" style={{ width: "min(100%, 740px)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <NovaAvatar size={46} alt="Nova AI" />
              <div>
                <div className="eyebrow">CAREER OS READY · GENERATED IN UNDER 1 MINUTE</div>
                <h1 style={{ margin: "4px 0 0" }}>Your Career Score: {launchResult.careerScore}/100</h1>
              </div>
            </div>
            <div
              className="metric-ring blue"
              style={{ width: 64, height: 64, "--progress": `${Math.max(4, Math.min(launchResult.careerScore, 100))}%` } as React.CSSProperties}
            >
              <span style={{ fontSize: 13 }}>{launchResult.careerScore}%</span>
            </div>
          </div>

          <div className="landing-journey-strip" style={{ marginTop: 12 }}>
            <span className="done">🏠 Beginner Camp</span>
            <i>→</i>
            <span className="active">⚔️ Skill Forest</span>
            <i>→</i>
            <span>🚀 Launch Pad</span>
            <i>→</i>
            <span>💼 Interview Arena</span>
            <i>→</i>
            <span>👑 Dream Job</span>
          </div>

          <div style={{ display: "grid", gap: 14, marginTop: 12 }}>
            <div style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-accent)", background: "var(--glass-tint)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13, color: "var(--blue)", marginBottom: 8 }}>
                <BriefcaseBusiness size={15} /> Top Recommended Jobs
              </div>
              <div style={{ display: "grid", gap: 7 }}>
                {launchResult.recommendedJobs.slice(0, 3).map((j) => (
                  <div key={j.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: "var(--ink)" }}>
                    <span>
                      <b>{j.title}</b> · {j.company} ({j.location})
                    </span>
                    <strong style={{ color: "var(--emerald)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{j.matchScore}%</strong>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
              <div style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-glass)", background: "var(--glass-soft)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13, color: "var(--ink)", marginBottom: 8 }}>
                  <Sparkles size={15} color="var(--blue)" /> Priority Skills &amp; Courses
                </div>
                <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 8px" }}>
                  Focus skills: <b style={{ color: "var(--ink)" }}>{launchResult.recommendedSkills.join(", ")}</b>
                </p>
                <div style={{ display: "grid", gap: 12 }}>
                  {launchResult.recommendedCourses.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        border: "1px solid var(--border-glass)",
                        background: "var(--glass-surface)",
                        fontSize: 12,
                        color: "var(--body)",
                        display: "grid",
                        gap: 8,
                      }}
                    >
                      <CourseThumbnailVideo
                        title={c.title}
                        videoTitle={c.videoTitle}
                        videoUrl={c.videoUrl}
                        duration={c.duration}
                        difficulty={c.difficulty}
                        provider={c.provider || c.source}
                        path={c.path}
                        thumbnailKey={c.thumbnailKey}
                        compact
                      />
                      <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13.5, color: "var(--ink)" }}>
                        <BookOpen size={14} color="var(--blue)" style={{ flexShrink: 0 }} /> {c.title}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)" }}>
                        {c.provider || c.source} · {c.duration} · {c.difficulty}
                      </div>
                      {c.recommendedProject && (
                        <div className="visual-project-chip">
                          <strong>Build:</strong> {c.recommendedProject}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ padding: 14, borderRadius: 12, border: "1px solid var(--border-glass)", background: "var(--glass-soft)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 13, color: "var(--ink)", marginBottom: 8 }}>
                  <Map size={15} color="var(--emerald)" /> 30-Day &amp; 90-Day Roadmap
                </div>
                <div style={{ display: "grid", gap: 6 }}>
                  {(launchResult.roadmap90Days?.milestones?.length ? launchResult.roadmap90Days.milestones : launchResult.plan30Days.map((p, idx) => ({ title: p, period: `Phase ${idx + 1}` }))).slice(0, 3).map((m, idx) => (
                    <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12, color: "var(--body)" }}>
                      <span className="timeline-marker" style={{ width: 18, height: 18, fontSize: 10 }}>{idx + 1}</span>
                      <div>
                        <strong style={{ color: "var(--blue)", fontSize: 11 }}>{m.period}</strong>
                        <div>{m.title}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="onboard-controls" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="button button-primary" onClick={() => router.push("/dashboard")}>
              {t("onboard.launchNow")} <ArrowRight size={15} />
            </button>
          </div>
        </section>
      ) : (
        <div className="onboard-card" style={{ width: "min(100%, 740px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <NovaAvatar size={38} alt="Nova AI" />
            <div>
              <div className="eyebrow">1-MINUTE SETUP · CHOOSE HOW YOU START</div>
              <h1 style={{ margin: "2px 0 0" }}>Talk to Nova or drop your resume.</h1>
            </div>
          </div>
          <p className="onboard-lede">
            🎯 Instant Career Score · 🗺️ 5-Stage Quest Map · 🎬 Courses &amp; Remote Jobs
          </p>

          <div className="memory-filter-tabs" role="tablist" aria-label="Onboarding mode" style={{ marginBottom: 18 }}>
            <button type="button" className={entryMode === "resume" ? "active" : ""} onClick={() => setEntryMode("resume")}>
              <UploadCloud size={13} style={{ verticalAlign: "middle", marginRight: 5 }} /> {t("onboard.uploadResume")}
            </button>
            <button type="button" className={entryMode === "voice" ? "active" : ""} onClick={() => setEntryMode("voice")}>
              <Mic size={13} style={{ verticalAlign: "middle", marginRight: 5 }} /> {t("onboard.voiceOnboard")}
            </button>
            <button type="button" className={entryMode === "chat" ? "active" : ""} onClick={() => setEntryMode("chat")}>
              <MessageSquare size={13} style={{ verticalAlign: "middle", marginRight: 5 }} /> {t("onboard.chatNova")}
            </button>
          </div>

          {entryMode === "resume" && (
            <div style={{ marginBottom: 18 }}>
              <label
                className="upload-box"
                style={{
                  minHeight: 100,
                  border: "1.5px dashed var(--border-accent)",
                  borderRadius: 12,
                  background: "var(--glass-tint)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  padding: 16,
                  cursor: parsing ? "wait" : "pointer",
                  textAlign: "center",
                }}
              >
                <input
                  type="file"
                  accept=".pdf,.txt,.md,text/plain,application/pdf"
                  disabled={parsing}
                  style={{ display: "none" }}
                  onChange={(e) => void handleResumeUpload(e.target.files?.[0] || null)}
                />
                {parsing ? <LoaderCircle className="spin" size={20} color="var(--blue)" /> : <UploadCloud size={20} color="var(--blue)" />}
                <b style={{ fontSize: 13, color: "var(--ink)" }}>
                  {parsing ? "Reading your resume & extracting wins…" : "Drop your PDF/TXT resume to auto-fill everything"}
                </b>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>Auto-populates role, skills, and achievements</span>
              </label>
            </div>
          )}

          {entryMode === "voice" && (
            <div style={{ marginBottom: 18, padding: 14, borderRadius: 12, border: "1px solid var(--border-accent)", background: "var(--glass-tint)", display: "grid", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <strong style={{ fontSize: 13, color: "var(--ink)" }}>Speak for 30 seconds: who you are, top skills, and target role</strong>
                <button
                  type="button"
                  className="button button-primary"
                  style={{ minHeight: 36, padding: "0 14px", fontSize: 12, background: listening ? "var(--rose)" : undefined }}
                  onClick={toggleVoiceOnboard}
                >
                  {listening ? <MicOff size={14} /> : <Mic size={14} />}
                  {listening ? t("voice.listening") : t("voice.tapSpeak")}
                </button>
              </div>
              <textarea
                rows={3}
                value={voiceTranscript}
                onChange={(e) => setVoiceTranscript(e.target.value)}
                placeholder="Example: My name is Priya, I am a frontend engineer with 3 years of React and TypeScript, aiming for Senior Full-Stack AI Engineer."
                style={{ width: "100%", borderRadius: 8, border: "1px solid var(--input-border)", padding: 10, fontSize: 13, color: "var(--ink)", background: "var(--input-bg)" }}
              />
              <div>
                <button
                  type="button"
                  className="button button-secondary"
                  disabled={parsing || voiceTranscript.trim().length < 20}
                  onClick={() => void extractFromText(voiceTranscript, "Voice Intro")}
                >
                  {parsing ? <LoaderCircle className="spin" size={14} /> : <Sparkles size={14} />} Auto-fill profile from voice
                </button>
              </div>
            </div>
          )}

          {entryMode === "chat" && (
            <div style={{ marginBottom: 18, padding: 14, borderRadius: 12, border: "1px solid var(--border-glass)", background: "var(--glass-soft)", display: "grid", gap: 10 }}>
              <div style={{ display: "grid", gap: 8, maxHeight: 190, overflowY: "auto" }}>
                {chatLog.map((m, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "8px 11px",
                      borderRadius: 9,
                      background: m.role === "nova" ? "var(--glass-tint)" : "var(--glass-surface-strong)",
                      border: "1px solid var(--border-glass)",
                      fontSize: 13,
                      color: "var(--ink)",
                    }}
                  >
                    <strong style={{ fontSize: 11, color: m.role === "nova" ? "var(--blue)" : "var(--muted)", display: "block" }}>
                      {m.role === "nova" ? "NOVA AI" : "YOU"}
                    </strong>
                    {m.text}
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void submitChatTurn(e)} style={{ display: "flex", gap: 8 }}>
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={NOVA_QUESTIONS[Math.min(chatStep, 2)].placeholder}
                  style={{ flex: 1, height: 38, borderRadius: 8, border: "1px solid var(--input-border)", padding: "0 12px", fontSize: 13, color: "var(--ink)", background: "var(--input-bg)" }}
                />
                <button type="submit" className="button button-primary" disabled={busy || !chatInput.trim()} style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}>
                  {busy ? <LoaderCircle className="spin" size={14} /> : "Send"}
                </button>
              </form>
            </div>
          )}

          {importedSummary && (
            <div
              role="status"
              style={{
                marginBottom: 14,
                padding: "11px 13px",
                borderRadius: 10,
                background: "var(--success-bg)",
                border: "1px solid var(--success-border)",
                color: "var(--success-text)",
                fontSize: 13,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <span>{importedSummary}</span>
              {form.name.trim() && form.dreamCareer.trim() && (
                <button
                  type="button"
                  className="button button-primary"
                  style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                  onClick={() => void launchCareerOS()}
                  disabled={busy}
                >
                  <Sparkles size={13} /> {busy ? "Generating…" : t("onboard.buildPlan")}
                </button>
              )}
            </div>
          )}

          <div className="form-grid">
            <label className="field">
              Your name
              <input name="name" placeholder="e.g. Aarav Patel" value={form.name} onChange={update} />
            </label>
            <label className="field">
              Target career role
              <input name="dreamCareer" placeholder="e.g. Product Engineer" value={form.dreamCareer} onChange={update} />
            </label>
            {step >= 1 && (
              <>
                <label className="field">
                  Current role
                  <input name="currentRole" placeholder="e.g. Software Developer" value={form.currentRole} onChange={update} />
                </label>
                <label className="field">
                  Country (optional)
                  <input name="country" placeholder="e.g. India, US, Remote" value={form.country} onChange={update} />
                </label>
              </>
            )}
            <label className="field full-field">
              Top skills (comma separated)
              <input name="skills" placeholder="React, TypeScript, SQL, Product Strategy…" value={form.skills} onChange={update} />
            </label>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="onboard-controls">
            <button
              type="button"
              className="button button-back"
              onClick={() => setStep((s) => (s === 0 ? 1 : 0))}
            >
              {step === 0 ? "Show extra fields" : <><ArrowLeft size={14} /> Fewer fields</>}
            </button>
            <button
              type="button"
              className="button button-primary"
              disabled={busy || !form.name.trim() || !form.dreamCareer.trim()}
              onClick={() => void launchCareerOS()}
            >
              {busy ? (
                <>
                  <LoaderCircle className="spin" size={14} /> Generating Career OS…
                </>
              ) : (
                <>
                  <Sparkles size={14} /> {t("onboard.buildPlan")} <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
