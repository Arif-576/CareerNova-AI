"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useFirebaseCloud } from "@/components/firebase-provider";
import {
  loadRoadmapCompletionsFromCloud,
  sanitizeFirestoreId,
  saveGoalToCloud,
  saveRoadmapCompletionToCloud,
} from "@/lib/firestore-sync";
import {
  ArrowDown,
  ArrowRight,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Copy,
  FolderGit2,
  LoaderCircle,
  Lock,
  Map,
  Mic,
  Mic2,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  UploadCloud,
  Volume2,
  Zap,
} from "lucide-react";
import { CourseThumbnailVideo } from "@/components/course-thumbnail";
import { useLanguage } from "@/components/language-provider";
import {
  LandmarkIllustration,
  LevelProgressionMap,
  SkillBundleCard,
} from "@/components/visual-progression";
import { buildSkillBundle } from "@/lib/mentor-context";

type Mode = "analysis" | "matches" | "roadmap" | "interview" | "coach";

const interviewQuestions: Record<"behavioral" | "hr" | "technical" | "mock" | "leadership", string[]> = {
  behavioral: [
    "Tell me about a complex challenge you faced and how you handled it.",
    "Describe a time you disagreed with a stakeholder or teammate and how you resolved it.",
    "Share an accomplishment you are proudest of and what made it impactful.",
  ],
  hr: [
    "What kind of team and work environment help you do your best work?",
    "Why are you looking to make your next career move right now?",
  ],
  technical: [
    "Walk me through how you would approach an ambiguous problem relevant to your target role.",
    "Tell me about a technical or product trade-off you had to make under time pressure.",
  ],
  mock: [
    "Tell me about yourself and why this role is your next step.",
    "What would your first 30 days look like if you joined our team?",
  ],
  leadership: [
    "Tell me about a time you drove clarity or alignment when goals were shifting.",
    "Describe how you mentored someone or raised the bar for your team.",
  ],
};

type SimulatorRound = {
  id: string;
  question: string;
  answer: string;
  durationSec: number;
  result: Record<string, any>;
};

type MemoryCue = { id: string; title: string; detail: string; evidence: string };
type SavedRole = {
  id: string;
  company: string;
  role_title: string;
  fit_report?: { interviewThemes?: string[]; requirements?: { requirement?: string; gap?: string }[] };
};

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CoachTool({ mode }: { mode: Mode }) {
  const { lang, speechLocale, t } = useLanguage();
  const [input, setInput] = useState("");
  const [profilePrefill, setProfilePrefill] = useState("");
  const [role, setRole] = useState("coach");
  const [questionType, setQuestionType] = useState<keyof typeof interviewQuestions>("behavioral");
  const [simRole, setSimRole] = useState("");
  const [savedRoles, setSavedRoles] = useState<SavedRole[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [difficulty, setDifficulty] = useState<"Foundational" | "Intermediate" | "Senior">("Intermediate");
  const [activeQuestion, setActiveQuestion] = useState(interviewQuestions.behavioral[0]);
  const [customQuestion, setCustomQuestion] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [rounds, setRounds] = useState<SimulatorRound[]>([]);
  const [memoryCues, setMemoryCues] = useState<MemoryCue[]>([]);
  const [horizon, setHorizon] = useState("90 days");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [roadmapGamification, setRoadmapGamification] = useState<any>(null);
  const [topBundle, setTopBundle] = useState<any>(null);
  const [error, setError] = useState("");
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setVoiceSupported(Boolean(SR));
    }
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {}
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (mode === "interview") {
      Promise.all([
        fetch("/api/career-os").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch("/api/applications").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]).then(([osData, appsData]) => {
        if (cancelled) return;
        if (Array.isArray(osData?.memories)) setMemoryCues(osData.memories.slice(0, 6));
        if (Array.isArray(appsData?.applications)) setSavedRoles(appsData.applications.slice(0, 12));
      });
    } else if (mode === "analysis" || mode === "matches" || mode === "roadmap" || mode === "coach") {
      const gapParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("gap") : "";
      Promise.all([
        fetch("/api/profile").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch("/api/insights").then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch("/api/mentor-brief").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]).then(([profileData, insightsData, briefData]) => {
        if (cancelled) return;
        if (briefData?.brief?.gamification) {
          setRoadmapGamification(briefData.brief.gamification);
        }
        if (briefData?.brief?.topSkill) {
          setTopBundle(
            buildSkillBundle(
              briefData.brief.topSkill,
              briefData.brief.position?.targetRole || "Target Role",
              { topJobTitle: briefData.brief.topJob?.title },
            ),
          );
        }
        const p = profileData?.profile;
        const gaps: string[] = Array.isArray(insightsData?.skillGaps)
          ? insightsData.skillGaps.slice(0, 3).map((g: any) => g.requirement)
          : [];
        const parts: string[] = [];
        if (p?.current_role) parts.push(`Role: ${p.current_role}`);
        if (Array.isArray(p?.skills) && p.skills.length) parts.push(`Skills: ${p.skills.slice(0, 5).join(", ")}`);
        if (p?.dream_career) parts.push(`Goal: ${p.dream_career}`);
        if (gapParam) parts.push(`Priority gap: ${gapParam}`);
        else if (gaps.length) parts.push(`Gaps: ${gaps.join(", ")}`);

        const prefill = parts.join(" · ");
        if (prefill) {
          setProfilePrefill(prefill);
          setInput((current) => (current.trim() ? current : prefill));
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [mode]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const title = {
    analysis: "Visual Skill Tree & Readiness",
    matches: "Top Role Matches",
    roadmap: "Career Quest Journey Map",
    interview: "Interview Arena Drills",
    coach: "Ask Nova AI",
  }[mode];

  function handleCategoryChange(nextCat: keyof typeof interviewQuestions) {
    setQuestionType(nextCat);
    setCustomQuestion(false);
    setActiveQuestion(interviewQuestions[nextCat][0]);
  }

  function handleRoleSelect(roleId: string) {
    setSelectedRoleId(roleId);
    const found = savedRoles.find((r) => r.id === roleId);
    if (!found) {
      setSimRole("");
      return;
    }
    setSimRole(`${found.role_title} at ${found.company}`);
    const theme = found.fit_report?.interviewThemes?.[0];
    const gap = found.fit_report?.requirements?.find((req) => req?.gap)?.requirement;
    if (theme) {
      setCustomQuestion(true);
      setActiveQuestion(`For our ${found.role_title} team at ${found.company}: Tell me about a project demonstrating ${theme}.`);
    } else if (gap) {
      setCustomQuestion(true);
      setActiveQuestion(`How have you approached or ramped up on ${gap} in your work, and how would you apply it at ${found.company}?`);
    }
  }

  function toggleVoiceDictation() {
    if (!voiceSupported) return;
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = speechLocale;
    recognition.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + " ";
        }
      }
      if (transcript.trim()) {
        setInput((prev) => `${prev ? `${prev.trim()} ` : ""}${transcript.trim()}`);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    if (mode === "interview" && !timerRunning && elapsedSec === 0) setTimerRunning(true);
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = speechLocale;
    utter.rate = 0.98;
    window.speechSynthesis.speak(utter);
  }

  function speakPrompt() {
    speakText(activeQuestion);
  }

  function cyclePrompt() {
    const bank = interviewQuestions[questionType];
    const currentIdx = bank.indexOf(activeQuestion);
    const next = bank[(currentIdx + 1) % bank.length];
    setCustomQuestion(false);
    setActiveQuestion(next);
    setElapsedSec(0);
    setTimerRunning(false);
  }

  function startFollowUp(followUpQuestion: string) {
    setCustomQuestion(true);
    setActiveQuestion(followUpQuestion);
    setInput("");
    setElapsedSec(0);
    setTimerRunning(true);
    answerRef.current?.focus();
  }

  const submit = async () => {
    if (input.trim().length < 10) {
      setError("Share a little more detail so Nova can give useful, specific guidance.");
      return;
    }
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setListening(false);
    }
    setBusy(true);
    setError("");
    if (mode !== "interview") setResult(null);

    const apiQuestionType: "behavioral" | "hr" | "technical" | "mock" =
      questionType === "leadership" ? "behavioral" : questionType;

    const payloadInput =
      mode === "interview"
        ? `QUESTION: ${activeQuestion} ANSWER: [Target role: ${simRole.trim() || "Target role"} | Level: ${difficulty}] ${input}`
        : input;

    try {
      const r = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          input: payloadInput,
          horizon,
          tone: role,
          questionType: apiQuestionType,
          lang,
        }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Request failed");

      if (mode === "interview") {
        setTimerRunning(false);
        setRounds((prev) => [
          {
            id: `${Date.now()}`,
            question: activeQuestion,
            answer: input,
            durationSec: elapsedSec,
            result: d.result,
          },
          ...prev,
        ]);
        setResult(d.result);
      } else {
        setResult(d.result);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tool-layout">
      <section className="tool-intro">
        <div className="tool-icon">
          <Icon mode={mode} />
        </div>
        <div className="eyebrow">CAREERNOVA · {mode === "interview" ? "INTERVIEW ARENA" : mode.toUpperCase()}</div>
        <h1>{title}</h1>
        <p>
          {mode === "interview"
            ? "Timed voice + STAR scoring."
            : mode === "roadmap"
              ? "Clear quests from 🏠 Beginner Camp to 👑 Dream Job Kingdom."
              : "Concise missions backed by your profile, jobs, and skill gaps."}
        </p>
      </section>

      {mode === "roadmap" && roadmapGamification && !result && (
        <div style={{ marginBottom: 16 }}>
          <LevelProgressionMap
            xp={roadmapGamification.xp}
            level={roadmapGamification.level}
            levelTitle={roadmapGamification.levelTitle}
            nextLevelXp={roadmapGamification.nextLevelXp}
            levelProgressPct={roadmapGamification.levelProgressPct}
            streakDays={roadmapGamification.streakDays}
            weeklyChallenge={roadmapGamification.weeklyChallenge}
            quests={roadmapGamification.quests}
            rewards={roadmapGamification.rewards}
            levels={roadmapGamification.levels}
            badges={roadmapGamification.badges}
            vertical
          />
          {topBundle && (
            <div style={{ marginTop: 14 }}>
              <SkillBundleCard bundle={topBundle} />
            </div>
          )}
        </div>
      )}

      <div className="tool-card">
        <div className="tool-card-top">
          <span>
            <Sparkles size={14} /> {mode === "interview" ? "ARENA DRILL" : mode === "roadmap" ? "CUSTOMIZE JOURNEY MAP" : "NOVA MISSION PROMPT"}
          </span>
          <span className="privacy-label">Private</span>
        </div>

        {mode === "roadmap" && (
          <label className="field">
            Planning horizon
            <select value={horizon} onChange={(e) => setHorizon(e.target.value)}>
              {["30 days", "90 days", "6 months", "1 year"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        )}

        {mode === "coach" && (
          <label className="field">
            Who would be most helpful right now?
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="coach">Career coach</option>
              <option value="recruiter">Recruiter</option>
              <option value="founder">Founder mentor</option>
              <option value="friend">Supportive friend</option>
            </select>
          </label>
        )}

        {mode === "interview" && (
          <>
            {savedRoles.length > 0 && (
              <label className="field">
                Tailor drill to a saved role in your pipeline
                <select value={selectedRoleId} onChange={(e) => handleRoleSelect(e.target.value)}>
                  <option value="">General interview practice</option>
                  {savedRoles.map((sr) => (
                    <option key={sr.id} value={sr.id}>
                      {sr.role_title} · {sr.company}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="sim-toolbar">
              <label className="field">
                Target role focus
                <input
                  value={simRole}
                  onChange={(e) => setSimRole(e.target.value)}
                  placeholder="e.g. Senior Product Designer"
                />
              </label>
              <label className="field">
                Interview category
                <select
                  value={questionType}
                  onChange={(e) => handleCategoryChange(e.target.value as keyof typeof interviewQuestions)}
                >
                  <option value="behavioral">Behavioral (STAR)</option>
                  <option value="technical">Role problem solving</option>
                  <option value="leadership">Leadership & influence</option>
                  <option value="hr">Culture & motivation</option>
                  <option value="mock">Mock opener</option>
                </select>
              </label>
              <label className="field">
                Difficulty level
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}>
                  <option value="Foundational">Foundational</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Senior">Senior / Lead</option>
                </select>
              </label>
            </div>

            <div className="sim-prompt-card">
              <div style={{ flex: 1, minWidth: 0 }}>
                <span>Interviewer prompt · {difficulty}</span>
                {customQuestion ? (
                  <input
                    style={{
                      width: "100%",
                      marginTop: 6,
                      border: "1px solid var(--input-border)",
                      borderRadius: 7,
                      padding: "8px 10px",
                      font: "600 14px Manrope, sans-serif",
                      color: "var(--ink)",
                      background: "var(--input-bg)",
                    }}
                    value={activeQuestion}
                    onChange={(e) => setActiveQuestion(e.target.value)}
                    aria-label="Custom interview question"
                  />
                ) : (
                  <b>{activeQuestion}</b>
                )}
                <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                  <button type="button" className="sim-timer-btn" onClick={cyclePrompt}>
                    Next prompt
                  </button>
                  <button type="button" className="sim-timer-btn" onClick={() => setCustomQuestion((v) => !v)}>
                    {customQuestion ? "Use prompt bank" : "Write custom question"}
                  </button>
                  <button type="button" className="sim-timer-btn" onClick={speakPrompt} aria-label="Read question aloud">
                    <Volume2 size={13} /> Read aloud
                  </button>
                </div>
              </div>

              <div className="sim-timer" aria-label="Answer timer">
                <Clock size={15} color={elapsedSec > 135 ? "var(--amber)" : "var(--muted)"} />
                <span className="sim-timer-readout" style={{ color: elapsedSec > 135 ? "var(--amber)" : "var(--ink)" }}>
                  {formatTimer(elapsedSec)}
                </span>
                <button
                  type="button"
                  className="sim-timer-btn"
                  onClick={() => setTimerRunning((v) => !v)}
                  aria-label={timerRunning ? "Pause timer" : "Start timer"}
                >
                  {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                  {timerRunning ? "Pause" : "Start"}
                </button>
                <button
                  type="button"
                  className="sim-timer-btn"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                  }}
                  aria-label="Reset timer"
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            {memoryCues.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--muted)", marginBottom: 6 }}>
                  Pull proof from your Career Memory:
                </span>
                <div className="memory-filter-tabs" style={{ marginBottom: 0 }}>
                  {memoryCues.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setInput((prev) =>
                          `${prev ? `${prev.trim()}\n\n` : ""}${m.title}: ${m.detail}${m.evidence ? ` (${m.evidence})` : ""}`,
                        )
                      }
                    >
                      + {m.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <label className="field tool-input">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <span>{mode === "interview" ? "Your response (speak or type)" : "Your career context"}</span>
            <div style={{ display: "flex", gap: 8 }}>
              {voiceSupported && (
                <button
                  type="button"
                  className="sim-timer-btn"
                  style={listening ? { background: "rgba(220,38,38,.14)", borderColor: "rgba(248,113,113,.45)", color: "var(--rose)" } : undefined}
                  onClick={toggleVoiceDictation}
                >
                  {listening ? <MicOff size={13} /> : <Mic size={13} />}
                  {listening ? "Stop voice" : mode === "interview" ? "Speak answer" : t("voice.tapSpeak")}
                </button>
              )}
              {mode !== "interview" && profilePrefill && input !== profilePrefill && (
                <button type="button" className="sim-timer-btn" onClick={() => setInput(profilePrefill)}>
                  Reset to saved profile
                </button>
              )}
            </div>
          </div>
          <small>
            {mode === "interview"
              ? "Aim for a 60–120 second STAR answer: Situation, Task, Action, and measurable Result."
              : "Auto-filled from your CareerNova profile and skill gaps—add any nuance or click straight through."}
          </small>
          <textarea
            ref={answerRef}
            rows={mode === "interview" ? 6 : 4}
            maxLength={12000}
            placeholder={
              mode === "analysis"
                ? "Share your skills, experience, and the kind of work you want to do…"
                : mode === "matches"
                  ? "What are you good at, what work energizes you, and what do you want next?…"
                  : mode === "roadmap"
                    ? "What role or milestone are you working toward? Include your current experience and constraints…"
                    : mode === "interview"
                      ? "Speak with the mic above or type: I was leading… The challenge was… The measurable result was…"
                      : "What’s on your mind? What are you working toward, and what’s making it hard?"
            }
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (mode === "interview" && !timerRunning && elapsedSec === 0 && e.target.value.length > 5) {
                setTimerRunning(true);
              }
            }}
          />
          <span className="char-count">{input.length} / 12,000</span>
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button className="button button-primary tool-submit" onClick={submit} disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={15} /> {mode === "interview" ? "Evaluating…" : "Thinking…"}
            </>
          ) : (
            <>
              <Sparkles size={15} />
              {mode === "interview" ? "Submit round for scoring" : mode === "roadmap" ? "Generate interactive roadmap" : "Get my guidance"}
              <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>

      {mode === "interview" && rounds.length > 0 ? (
        <section className="sim-transcript" aria-label="Simulation rounds">
          {rounds.map((round, index) => {
            const roundNum = rounds.length - index;
            const r = round.result;
            return (
              <article className="sim-round" key={round.id}>
                <div className="sim-round-head">
                  <b>Round {roundNum} evaluation</b>
                  <span>
                    {round.durationSec > 0 ? `${formatTimer(round.durationSec)} spoken pace · ` : ""}
                    Confidence {r.confidence ?? "—"} · Clarity {r.clarity ?? "—"} · Relevance {r.relevance ?? "—"}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: "var(--muted)", margin: "0 0 12px" }}>
                  <strong>Prompt:</strong> {round.question}
                </p>
                <div className="interview-scores">
                  {[
                    ["Confidence", r.confidence],
                    ["Clarity", r.clarity],
                    ["Relevance", r.relevance],
                  ].map(([k, v]) => (
                    <ScoreLine key={String(k)} label={String(k)} value={Number(v)} />
                  ))}
                </div>
                <p style={{ fontSize: 14, color: "var(--body)", lineHeight: 1.55 }}>{r.feedback}</p>
                {r.followUp && (
                  <div className="follow-up">
                    <b>Interviewer follow-up</b>
                    <p>{r.followUp}</p>
                    <div className="sim-followup-bar">
                      <button type="button" className="button button-secondary" onClick={() => startFollowUp(r.followUp)}>
                        Answer follow-up <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                )}
                <details className="mentor-steps-summary" style={{ marginTop: 12 }}>
                  <summary>
                    <ChevronDown size={14} /> Show more feedback &amp; stronger STAR example
                  </summary>
                  <div style={{ marginTop: 10 }}>
                    <ResultList title="What worked" items={r.whatWorked} />
                    <ResultList title="Try next time" items={r.improve} />
                    {r.strongerExample && (
                      <div className="example-answer">
                        <b>A stronger shape</b>
                        <p>{r.strongerExample}</p>
                      </div>
                    )}
                    <MentorIntelligencePanel r={r} />
                  </div>
                </details>
              </article>
            );
          })}
        </section>
      ) : (
        result && <Result mode={mode} result={result} onSpeak={speakText} speakLabel={t("voice.speakReply")} />
      )}
    </div>
  );
}

function Icon({ mode }: { mode: Mode }) {
  const P = { analysis: Compass, matches: Target, roadmap: Map, interview: Mic2, coach: Sparkles }[mode];
  return <P size={20} />;
}

function MentorIntelligencePanel({ r, hideTop = false }: { r: Record<string, any>; hideTop?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const steps = Array.isArray(r.analysisSteps) ? r.analysisSteps : [];
  const recs = Array.isArray(r.recommendations) ? r.recommendations : [];
  const primaryCourseRec = recs.find((rec: any) => rec?.videoUrl);
  const hasTopSummary = Boolean(r.whySelected || r.expectedHiringImpact || r.nextAction);
  if (!steps.length && !recs.length && !hasTopSummary) return null;

  return (
    <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
      {!hideTop && hasTopSummary && (
        <div className="mentor-rec-card">
          <div className="ai-compact-lines">
            <p>
              <strong>🎯 Next Mission:</strong> {r.nextAction || recs[0]?.nextAction || "Start your top recommended module."}
            </p>
            <p>
              <strong>⏱ Time Needed:</strong> {r.timeRequired || recs[0]?.timeRequired || "30 min today"}
            </p>
            <p>
              <strong>📈 Hiring Impact:</strong> {r.expectedHiringImpact || recs[0]?.hiringImpact || "Raises target role match readiness."}
            </p>
          </div>
          <div className="ai-action-row">
            <Link
              className="button button-primary"
              href={recs[0]?.href || "/learning"}
              style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
            >
              ▶ Start Now
            </Link>
            {(steps.length > 0 || recs.length > 0) && (
              <button type="button" className="show-more-btn" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
                {expanded ? (
                  <>
                    Show Less <ChevronUp size={13} />
                  </>
                ) : (
                  <>
                    Show More <ChevronDown size={13} />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {hideTop && (steps.length > 0 || recs.length > 0) && (
        <div className="ai-action-row">
          <button type="button" className="show-more-btn" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
            {expanded ? (
              <>
                Show Less <ChevronUp size={13} />
              </>
            ) : (
              <>
                Show More ({recs.length} insights) <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>
      )}

      {primaryCourseRec && (
        <SkillBundleCard
          bundle={{
            skill: primaryCourseRec.title || "Priority Skill",
            bestVideo: {
              title: primaryCourseRec.videoTitle || primaryCourseRec.title,
              url: primaryCourseRec.videoUrl,
              provider: primaryCourseRec.courseProvider || "Curated",
              duration: primaryCourseRec.timeRequired || "4 hrs",
              difficulty: primaryCourseRec.courseDifficulty || "Practical",
              thumbnailKey: primaryCourseRec.thumbnailKey || "software",
              path: "Software",
            },
            bestCourse: {
              title: primaryCourseRec.title,
              provider: primaryCourseRec.courseProvider || "Curated",
              url: primaryCourseRec.href || "/learning",
              duration: primaryCourseRec.timeRequired || "4 hrs",
              difficulty: primaryCourseRec.courseDifficulty || "Practical",
            },
            bestProject: primaryCourseRec.recommendedProject || "Ship 1 portfolio case study",
            estimatedTime: primaryCourseRec.timeRequired || "4 hrs · Week 1",
            hiringImpact: primaryCourseRec.hiringImpact || "Raises role match score",
            href: primaryCourseRec.href || "/learning",
          }}
          compact
        />
      )}

      {expanded && (
        <div className="ai-expanded-box">
          <div className="ai-expanded-meta">
            {r.whySelected && <span>Why: {r.whySelected}</span>}
            {r.confidenceLevel && (
              <>
                <span aria-hidden="true">·</span>
                <span>Confidence: {r.confidenceLevel}</span>
              </>
            )}
          </div>
          {steps.length > 0 && (
            <ul className="mentor-steps-list">
              {steps.map((s: string, idx: number) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          )}
          {recs.length > 0 && (
            <div className="mentor-rec-grid" style={{ marginTop: 10 }}>
              {recs.map((rec: any, idx: number) => (
                <article className="mentor-rec-card" key={rec.id || idx}>
                  <span className="mentor-rec-cat">{rec.category || "action"}</span>
                  <h3>{rec.title}</h3>
                  <div className="mentor-rec-meta">
                    {rec.why && (
                      <span>
                        <strong>Why:</strong> {rec.why}
                      </span>
                    )}
                    {rec.hiringImpact && (
                      <span>
                        <strong>Impact:</strong> {rec.hiringImpact}
                      </span>
                    )}
                  </div>
                  {rec.nextAction && (
                    <Link className="quiet-link" href={rec.href || "/learning"} style={{ fontSize: 12 }}>
                      {rec.nextAction} <ArrowRight size={12} />
                    </Link>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const LANDMARK_THEMES = [
  { emoji: "🏠", landmark: "Beginner Camp", reward: "Compass Token" },
  { emoji: "⚔️", landmark: "Skill Forest", reward: "Skill Crest" },
  { emoji: "🚀", landmark: "Project Launch Pad", reward: "Launch Badge" },
  { emoji: "💼", landmark: "Interview Arena", reward: "Arena Trophy" },
  { emoji: "👑", landmark: "Dream Job Kingdom", reward: "Kingdom Crown" },
];

function RoadmapInteractive({ r }: { r: Record<string, any> }) {
  const { user: cloudUser, authReady: cloudAuthReady, signInWithGoogle } = useFirebaseCloud();
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});
  const [syncedMilestones, setSyncedMilestones] = useState<Record<string, boolean>>({});
  const [openTasks, setOpenTasks] = useState<Record<number, boolean>>({ 0: true });
  const [syncingTitle, setSyncingTitle] = useState("");
  const [savingTaskKey, setSavingTaskKey] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState("");
  const [saveStatus, setSaveStatus] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; message: string; durable: boolean }
    | { kind: "error"; message: string; retry: () => void }
  >({ kind: "idle" });

  const rawMilestones = Array.isArray(r.milestones) ? r.milestones : [];
  const levels = rawMilestones.slice(0, 5);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/roadmap-progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data?.completedTaskKeys)) return;
        const nextMap: Record<string, boolean> = {};
        for (const k of data.completedTaskKeys as string[]) nextMap[k] = true;
        setCheckedTasks(nextMap);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!cloudAuthReady || !cloudUser) return;
    let cancelled = false;
    loadRoadmapCompletionsFromCloud(cloudUser.uid)
      .then((rows) => {
        if (cancelled || !rows.length) return;
        setCheckedTasks((prev) => {
          const next = { ...prev };
          for (const row of rows) {
            next[row.taskKey] = true;
            if (row.taskKey.startsWith("custom-roadmap-")) {
              next[`custom-roadmap:${row.taskKey.slice("custom-roadmap-".length)}`] = true;
            }
          }
          return next;
        });
      })
      .catch(() => {
        // Error logged by handleFirestoreError.
      });
    return () => {
      cancelled = true;
    };
  }, [cloudAuthReady, cloudUser]);

  async function persistRoadmapTask(rawKey: string, levelIdx: number, title: string) {
    const safeKey = `custom-roadmap:${rawKey.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 88)}`;
    const cloudKey = sanitizeFirestoreId(safeKey);
    if (checkedTasks[safeKey] || checkedTasks[cloudKey]) return;
    setSavingTaskKey(safeKey);
    setSaveStatus({ kind: "saving" });
    try {
      if (cloudUser) {
        const cloudRes = await saveRoadmapCompletionToCloud(cloudUser.uid, {
          taskKey: safeKey,
          level: Math.min(5, Math.max(1, levelIdx + 1)),
          xpAwarded: 25,
          taskTitle: title,
        });
        setCheckedTasks((prev) => ({ ...prev, [safeKey]: true, [cloudRes.safeTaskKey]: true }));
        const msg = cloudRes.alreadyCompleted
          ? `"${title}" already saved — duplicate XP prevented.`
          : "Saved successfully (+25 XP)";
        setSaveStatus({ kind: "saved", message: msg, durable: true });
        setCelebrate(msg);
        setTimeout(() => setCelebrate(""), 3200);
        void fetch("/api/roadmap-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskKey: safeKey, level: Math.min(5, Math.max(1, levelIdx + 1)) }),
        }).catch(() => {});
        return;
      }

      const res = await fetch("/api/roadmap-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskKey: safeKey, level: Math.min(5, Math.max(1, levelIdx + 1)) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to save. Retry.");
      const isDurable = data.durable !== false && data.storageMode !== "local-dev-fallback";
      setCheckedTasks((prev) => ({ ...prev, [safeKey]: true }));
      const msg = data.alreadyCompleted
        ? `"${title}" already saved — duplicate XP prevented.`
        : isDurable
          ? `Saved successfully (+${data.xpAwarded ?? 25} XP)`
          : `Saved to temporary preview storage only — connect Cloud Save for permanent saves.`;
      setSaveStatus({ kind: "saved", message: msg, durable: isDurable });
      setCelebrate(msg);
      setTimeout(() => setCelebrate(""), 3200);
    } catch (err) {
      setSaveStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Unable to save. Retry.",
        retry: () => void persistRoadmapTask(rawKey, levelIdx, title),
      });
    } finally {
      setSavingTaskKey(null);
    }
  }

  async function syncMilestoneToGoals(milestoneTitle: string) {
    setSyncingTitle(milestoneTitle);
    setSaveStatus({ kind: "saving" });
    try {
      if (cloudUser) {
        await saveGoalToCloud(cloudUser.uid, { title: milestoneTitle.slice(0, 160), category: "Get a job" });
        setSyncedMilestones((prev) => ({ ...prev, [milestoneTitle]: true }));
        setSaveStatus({ kind: "saved", message: "Saved successfully", durable: true });
        setCelebrate(`Quest locked in Cloud Goals: "${milestoneTitle}"`);
        setTimeout(() => setCelebrate(""), 3000);
        void fetch("/api/goals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: milestoneTitle.slice(0, 160), category: "Get a job" }),
        }).catch(() => {});
        return;
      }

      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: milestoneTitle.slice(0, 160), category: "Get a job" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to save. Retry.");
      const isDurable = data.durable !== false && data.storageMode !== "local-dev-fallback";
      setSyncedMilestones((prev) => ({ ...prev, [milestoneTitle]: true }));
      setSaveStatus({
        kind: "saved",
        message: isDurable
          ? "Saved successfully"
          : "Saved to temporary preview storage only — connect Cloud Save for permanent saves.",
        durable: isDurable,
      });
      setCelebrate(
        isDurable
          ? `Quest locked in Goals: "${milestoneTitle}"`
          : `Quest stored in temporary preview only: "${milestoneTitle}"`,
      );
      setTimeout(() => setCelebrate(""), 3000);
    } catch (err) {
      setSaveStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Unable to save. Retry.",
        retry: () => void syncMilestoneToGoals(milestoneTitle),
      });
    } finally {
      setSyncingTitle("");
    }
  }

  return (
    <section className="result-card">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div>
          <span className="mentor-rec-cat">
            <Trophy size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
            {r.horizon || "90 DAYS"} CAREER JOURNEY MAP
          </span>
          <h2 style={{ marginTop: 4 }}>{r.goal}</h2>
        </div>
      </div>

      {saveStatus.kind === "saving" && (
        <div className="job-notice" role="status" aria-live="polite" style={{ marginTop: 10 }}>
          <span>Saving...</span>
        </div>
      )}

      {saveStatus.kind === "saved" && (
        <div
          className="job-notice"
          role="status"
          aria-live="polite"
          style={{
            marginTop: 10,
            borderColor: saveStatus.durable ? "var(--success-border)" : "#f59e0b",
            background: saveStatus.durable ? "var(--success-bg)" : "rgba(245, 158, 11, 0.12)",
            color: saveStatus.durable ? "var(--success-text)" : "#92400e",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span>{saveStatus.message}</span>
            {!saveStatus.durable && !cloudUser && (
              <button
                type="button"
                className="show-more-btn"
                style={{ minHeight: 26, padding: "0 10px", fontSize: 12 }}
                onClick={() => void signInWithGoogle()}
              >
                Enable Cloud Save
              </button>
            )}
          </span>
          <button type="button" onClick={() => setSaveStatus({ kind: "idle" })} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {saveStatus.kind === "error" && (
        <div
          className="form-error"
          role="alert"
          style={{
            marginTop: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span>{saveStatus.message}</span>
          <button
            type="button"
            className="show-more-btn"
            style={{ minHeight: 28, padding: "0 10px", fontSize: 12 }}
            onClick={saveStatus.retry}
          >
            Retry
          </button>
        </div>
      )}

      {celebrate && saveStatus.kind === "saved" && (
        <div className="celebration-toast achievement-pop" role="status" style={{ marginTop: 10 }}>
          <Sparkles size={15} /> {celebrate}
        </div>
      )}

      <div className="journey-map-track vertical" style={{ marginTop: 14 }}>
        {levels.map((m: any, idx: number) => {
          const tasks = Array.isArray(m.tasks) ? m.tasks : [];
          const completedCount = tasks.filter((t: any) => {
            const safeKey = `custom-roadmap:${`${m.title}-${t.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 88)}`;
            return Boolean(checkedTasks[safeKey]);
          }).length;
          const allDone = tasks.length > 0 && completedCount === tasks.length;
          const isActive = !allDone && idx === 0;
          const stateClass = allDone ? "completed" : isActive ? "active" : "locked";
          const synced = Boolean(syncedMilestones[m.title]);
          const tasksVisible = Boolean(openTasks[idx]);
          const theme = LANDMARK_THEMES[idx] || LANDMARK_THEMES[LANDMARK_THEMES.length - 1];

          return (
            <div className="journey-segment vertical" key={`${m.title}-${idx}`}>
              <div className={`journey-landmark ${stateClass}`}>
                <LandmarkIllustration level={idx + 1} stateClass={stateClass} />
                <div className="journey-landmark-top">
                  <span className={`journey-emoji-orb ${stateClass}`} aria-hidden="true">
                    <span>{theme.emoji}</span>
                    <span className="journey-state-badge">
                      {allDone ? <Check size={10} /> : isActive ? <Play size={9} fill="currentColor" /> : <Lock size={9} />}
                    </span>
                  </span>
                  <div className="level-node-meta">
                    <span>LVL {idx + 1}</span>
                    <span>·</span>
                    <span style={{ color: allDone ? "var(--emerald)" : "var(--blue)" }}>+{(idx + 1) * 100} XP</span>
                  </div>
                </div>

                <div className="journey-landmark-name">
                  {theme.emoji} {theme.landmark}
                </div>
                <h3>{m.title}</h3>
                <p>{m.period}</p>

                <div className="journey-reward-row">
                  <Trophy size={11} />
                  <span>Reward: {theme.reward}</span>
                </div>

                <div className="level-node-foot">
                  <button
                    type="button"
                    className="show-more-btn"
                    style={{ minHeight: 28, padding: "0 9px", fontSize: 11.5 }}
                    onClick={() => setOpenTasks((prev) => ({ ...prev, [idx]: !tasksVisible }))}
                  >
                    {tasksVisible ? "Hide quests" : `Quests (${completedCount}/${tasks.length})`}
                  </button>
                  <button
                    type="button"
                    className="quiet-link"
                    style={{ border: 0, background: "none", cursor: "pointer", fontSize: 12 }}
                    disabled={synced || syncingTitle === m.title}
                    onClick={() => void syncMilestoneToGoals(m.title)}
                  >
                    {synced ? "Tracked ✓" : "+ Track"}
                  </button>
                </div>

                {tasksVisible && tasks.length > 0 && (
                  <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 6, borderTop: "1px solid var(--line-soft)", paddingTop: 8 }}>
                    {tasks.map((t: any) => {
                      const rawKey = `${m.title}-${t.title}`;
                      const safeKey = `custom-roadmap:${rawKey.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 88)}`;
                      const done = Boolean(checkedTasks[safeKey]);
                      return (
                        <li key={t.title} style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={done}
                            disabled={done || savingTaskKey === safeKey}
                            onChange={() => void persistRoadmapTask(rawKey, idx, t.title)}
                            aria-label={`Mark ${t.title} complete`}
                            style={{ marginTop: 2, width: 15, height: 15, flexShrink: 0 }}
                          />
                          <span style={{ opacity: done ? 0.6 : 1, textDecoration: done ? "line-through" : "none", color: "var(--ink)" }}>
                            <b>{t.title}</b> ({t.minutes}m){done ? " · Saved ✓" : " · +25 XP"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              {idx < levels.length - 1 && (
                <div className={`journey-connector vertical ${allDone ? "completed" : ""}`} aria-hidden="true">
                  <span className="journey-path-line" />
                  <ArrowDown size={14} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {r.firstStep && (
        <div className="ai-compact-lines" style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "var(--glass-soft)", border: "1px solid var(--border-glass)" }}>
          <p>
            <strong>🎯 Next Mission:</strong> {r.nextAction || r.firstStep}
          </p>
          <p>
            <strong>⏱ Time Needed:</strong> {r.timeRequired || "30–45 min today"}
          </p>
          <p>
            <strong>📈 Hiring Impact:</strong> {r.expectedHiringImpact || "Unlocks next milestone badge & callback momentum."}
          </p>
        </div>
      )}
      <MentorIntelligencePanel r={r} hideTop />
    </section>
  );
}

function Result({
  mode,
  result: r,
  onSpeak,
  speakLabel,
}: {
  mode: Mode;
  result: Record<string, any>;
  onSpeak?: (text: string) => void;
  speakLabel?: string;
}) {
  const [showMoreAnalysis, setShowMoreAnalysis] = useState(false);
  const [selectedGapIdx, setSelectedGapIdx] = useState(0);

  if (mode === "analysis") {
    const strengths = Array.isArray(r.strengths) ? r.strengths : [];
    const gaps = Array.isArray(r.gaps) ? r.gaps : [];
    const selectedGap = gaps[selectedGapIdx] || gaps[0] || "";
    const autoBundle = selectedGap ? buildSkillBundle(selectedGap, r.summary || "Target Role") : null;

    return (
      <section className="result-card">
        <h2>Visual Skill Tree &amp; Readiness</h2>
        <ScoreLine label="Career readiness" value={r.careerReadiness} />

        <div className="skill-tree-canvas" style={{ marginTop: 14 }}>
          <div className="tree-root-node">
            <Zap size={15} />
            <span>Target Readiness: {r.careerReadiness ?? 75}%</span>
          </div>
          <div className="tree-branches">
            <div className="tree-branch-col">
              <div className="tree-branch-label">Unlocked Core</div>
              <div className="tree-node-stack">
                {strengths.slice(0, 4).map((s: string, idx: number) => (
                  <div className="tree-node unlocked" key={idx}>
                    <span className="tree-node-dot">
                      <Check size={12} />
                    </span>
                    <div>
                      <b>{s}</b>
                      <small>Verified strength</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="tree-branch-col">
              <div className="tree-branch-label">Priority Unlocks (tap to load course + video)</div>
              <div className="tree-node-stack">
                {gaps.slice(0, 4).map((g: string, idx: number) => (
                  <button
                    type="button"
                    onClick={() => setSelectedGapIdx(idx)}
                    className={`tree-node ${idx === 0 ? "next" : "locked"} ${selectedGapIdx === idx ? "selected" : ""}`}
                    key={idx}
                  >
                    <span className="tree-node-dot">
                      {idx === 0 ? <Play size={11} fill="currentColor" /> : <Lock size={12} />}
                    </span>
                    <div style={{ flex: 1, minWidth: 0, textAlign: "left" }}>
                      <b>{g}</b>
                      <small>{idx === 0 ? "Up Next · +100 XP" : "Tap for video & project"}</small>
                    </div>
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          {autoBundle && <SkillBundleCard bundle={autoBundle} compact />}
        </div>

        <div className="ai-compact-lines" style={{ marginTop: 14 }}>
          <p>
            <strong>🎯 Next Mission:</strong> {r.nextAction || `Unlock ${gaps[0] || "your top priority skill"} now`}
          </p>
          <p>
            <strong>⏱ Time Needed:</strong> {r.timeRequired || "Week 1 · 4–6 hours"}
          </p>
          <p>
            <strong>📈 Hiring Impact:</strong> {r.expectedHiringImpact || r.summary}
          </p>
        </div>

        <div className="ai-action-row" style={{ marginTop: 12 }}>
          <Link className="button button-primary" href={`/learning?q=${encodeURIComponent(gaps[0] || "")}`} style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}>
            ▶ Start Now
          </Link>
          <button type="button" className="show-more-btn" onClick={() => setShowMoreAnalysis((v) => !v)}>
            {showMoreAnalysis ? (
              <>
                Show Less <ChevronUp size={13} />
              </>
            ) : (
              <>
                Show More <ChevronDown size={13} />
              </>
            )}
          </button>
        </div>

        {showMoreAnalysis && (
          <div style={{ marginTop: 12 }}>
            <ResultList title="Opportunities" items={r.opportunities} />
            <ResultList title="Risks to watch" items={r.risks} />
            <ResultActions items={(Array.isArray(r.actions) ? r.actions : []).map((a: any) => `${a.title} — ${a.reason}`)} />
            <MentorIntelligencePanel r={r} />
          </div>
        )}
      </section>
    );
  }

  if (mode === "matches")
    return (
      <section className="result-card">
        <h2>Top Role Matches</h2>
        {(Array.isArray(r.matches) ? r.matches : []).map((m: any) => (
          <article className="match-result" key={m.title}>
            <div className="match-result-head">
              <div>
                <h3>{m.title}</h3>
                <span>
                  {m.difficulty} · {m.salary}
                </span>
              </div>
              <strong>
                {m.score}%<small>fit</small>
              </strong>
            </div>
            <p>{m.description}</p>
            <div className="skill-chips">
              {(Array.isArray(m.skills) ? m.skills : []).slice(0, 4).map((s: string) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </article>
        ))}
        <MentorIntelligencePanel r={r} hideTop />
      </section>
    );
  if (mode === "roadmap") return <RoadmapInteractive r={r} />;
  return (
    <section className="result-card">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <h2>Nova Next Mission</h2>
        {onSpeak && (r.nextAction || r.response) && (
          <button type="button" className="sim-timer-btn" onClick={() => onSpeak(String(r.nextAction || r.response))}>
            <Volume2 size={13} /> {speakLabel || "Read aloud"}
          </button>
        )}
      </div>
      <div className="ai-compact-lines" style={{ marginTop: 10 }}>
        <p>
          <strong>🎯 Next Mission:</strong> {r.nextAction || r.response}
        </p>
        <p>
          <strong>⏱ Time Needed:</strong> {r.timeRequired || "15–30 min today"}
        </p>
        <p>
          <strong>📈 Hiring Impact:</strong> {r.expectedHiringImpact || "Builds direct interview-ready proof."}
        </p>
      </div>
      <div className="ai-action-row">
        <Link className="button button-primary" href={r.recommendations?.[0]?.href || "/learning"} style={{ minHeight: 38, padding: "0 14px", fontSize: 13 }}>
          ▶ Start Now
        </Link>
        {r.oneQuestion && (
          <span style={{ fontSize: 12.5, color: "var(--muted)" }}>{r.oneQuestion}</span>
        )}
      </div>
      <MentorIntelligencePanel r={r} hideTop />
    </section>
  );
}

function ScoreLine({ label, value }: { label: string; value: number }) {
  const score = Number.isFinite(value) ? Math.max(0, Math.min(value, 100)) : 0;
  return (
    <div className="score-line">
      <span>{label}</span>
      <div>
        <i style={{ width: `${score}%` }} />
      </div>
      <b>{score}</b>
    </div>
  );
}

function ResultList({ title, items }: { title: string; items?: string[] }) {
  if (!Array.isArray(items) || !items.length) return null;
  return (
    <div className="result-list">
      <h3>{title}</h3>
      <ul>
        {items.map((x, i) => (
          <li key={i}>
            <CheckCircle2 size={14} />
            {x}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ResultActions({ items }: { items?: string[] }) {
  return <ResultList title="A few practical moves" items={items} />;
}

export function ResumeTool() {
  const { lang } = useLanguage();
  const [file, setFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [inputMode, setInputMode] = useState<"upload" | "paste" | "profile">("upload");
  const [role, setRole] = useState("");
  const [savedRoles, setSavedRoles] = useState<{ id: string; company: string; role_title: string; job_description?: string }[]>([]);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<any>(null);
  const [savedRewrites, setSavedRewrites] = useState<Record<number, boolean>>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/profile").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/applications").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([pData, aData]) => {
      if (cancelled) return;
      if (pData?.profile?.dream_career) {
        setRole((curr) => curr || String(pData.profile.dream_career));
      }
      if (Array.isArray(aData?.applications)) {
        setSavedRoles(aData.applications.slice(0, 12));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function pickSavedRole(appId: string) {
    setSelectedRoleId(appId);
    const found = savedRoles.find((r) => r.id === appId);
    if (!found) return;
    setRole(`${found.role_title} at ${found.company}`);
    if (found.job_description) {
      setJobDescription(found.job_description);
    }
  }

  const go = async () => {
    if (inputMode === "upload" && !file) {
      setError("Choose a resume file first, or switch to Paste text / Profile & Memory.");
      return;
    }
    if (inputMode === "paste" && resumeText.trim().length < 60) {
      setError("Paste at least a few resume bullets or summary lines (60+ characters).");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    setSavedRewrites({});
    try {
      const form = new FormData();
      if (inputMode === "upload" && file) form.append("file", file);
      if (inputMode === "paste") form.append("resumeText", resumeText.trim());
      if (inputMode === "profile") form.append("useProfileMemory", "true");
      form.append("targetRole", role);
      form.append("lang", lang);
      if (selectedRoleId) form.append("applicationId", selectedRoleId);
      if (jobDescription.trim()) form.append("jobDescription", jobDescription.trim());

      const r = await fetch("/api/resume", { method: "POST", body: form });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Resume review failed");
      setResult(d.result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resume review failed");
    } finally {
      setBusy(false);
    }
  };

  async function saveBulletToMemory(idx: number, bullet: { before: string; after: string; why: string }) {
    try {
      const r = await fetch("/api/career-os", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "memory.create",
          category: "achievement",
          title: bullet.after.slice(0, 140),
          detail: `Resume bullet tailored for ${role || "target role"}: ${bullet.after}\n\nWhy it works: ${bullet.why}`,
          evidence: `Rewritten from: "${bullet.before.slice(0, 140)}"`,
        }),
      });
      if (r.ok) {
        setSavedRewrites((prev) => ({ ...prev, [idx]: true }));
        setNotice("Rewritten bullet saved to Career Memory.");
      }
    } catch {
      setNotice("Could not save bullet right now.");
    }
  }

  async function copyBullet(idx: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 2000);
    } catch {}
  }

  const keywordGapQuery = Array.isArray(result?.keywords) ? result.keywords.slice(0, 3).join(", ") : "";

  return (
    <div className="tool-layout">
      <section className="tool-intro">
        <div className="tool-icon">
          <UploadCloud size={20} />
        </div>
        <div className="eyebrow">CAREERNOVA · RESUME STUDIO</div>
        <h1>Tailor your experience to the role in 60 seconds.</h1>
        <p>Audit against a saved job posting, get role-specific bullet rewrites, and save your strongest proof into Career Memory.</p>
      </section>
      <div className="tool-card">
        {savedRoles.length > 0 && (
          <label className="field">
            Tailor to a saved role (optional)
            <select value={selectedRoleId} onChange={(e) => pickSavedRole(e.target.value)}>
              <option value="">General role check (no specific job linked)</option>
              {savedRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.role_title} · {r.company}
                </option>
              ))}
            </select>
          </label>
        )}

        <label className="field">
          Target role <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Product designer" />
        </label>

        <div className="memory-filter-tabs" role="tablist" aria-label="Resume input method" style={{ marginTop: 12 }}>
          {(
            [
              ["upload", "Upload PDF / TXT"],
              ["paste", "Paste resume text"],
              ["profile", "Use saved Profile & Memory"],
            ] as const
          ).map(([modeKey, labelText]) => (
            <button
              key={modeKey}
              type="button"
              className={inputMode === modeKey ? "active" : ""}
              onClick={() => {
                setInputMode(modeKey);
                setError("");
              }}
            >
              {labelText}
            </button>
          ))}
        </div>

        {inputMode === "upload" ? (
          <label className="upload-box">
            <input
              type="file"
              accept=".pdf,.txt,.md,text/plain,application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <UploadCloud size={23} />
            <b>{file ? file.name : "Drop your resume here or browse"}</b>
            <span>PDF or plain text · Max 4 MB</span>
          </label>
        ) : inputMode === "paste" ? (
          <label className="field">
            Paste your resume bullets or summary
            <textarea
              rows={6}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your experience bullets, projects, and skills here…"
            />
          </label>
        ) : (
          <div className="memory-cue-box" style={{ marginTop: 8 }}>
            <b>Instant audit from your saved Profile & Career Memory</b>
            <span>Nova will evaluate your saved skills, experience summary, and Career Memory proof points against this role—no file upload needed.</span>
          </div>
        )}

        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600, color: "var(--blue)" }}>
            {jobDescription ? "Job description linked for keyword tailoring (click to edit)" : "+ Add job description to check exact keyword match"}
          </summary>
          <textarea
            rows={4}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job posting requirements here for ATS keyword matching…"
            style={{ marginTop: 8, width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--input-border)", background: "var(--input-bg)", color: "var(--ink)", fontSize: 13 }}
          />
        </details>

        {error && <p className="form-error">{error}</p>}
        <button className="button button-primary tool-submit" disabled={busy} onClick={go}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={15} /> Reviewing…
            </>
          ) : (
            <>
              {jobDescription || selectedRoleId ? "Tailor resume to role" : "Review my resume"} <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>

      {notice && (
        <div className="job-notice" role="status">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {result && (
        <section className="result-card">
          <h2>Your resume review</h2>
          <p>{result.summary}</p>
          {[
            ["ATS match", result.atsScore],
            ["Readability", result.readabilityScore],
            ["Recruiter appeal", result.recruiterScore],
          ].map(([k, v]) => (
            <ScoreLine key={String(k)} label={String(k)} value={Number(v)} />
          ))}
          <ResultList title="Strong foundations" items={result.strengths} />
          <ResultList title="Gaps to address" items={result.gaps} />
          <div className="result-list">
            <h3>Suggested rewrites</h3>
            {(Array.isArray(result.improvements) ? result.improvements : []).map((x: any, i: number) => (
              <article className="rewrite" key={i}>
                <small>BEFORE</small>
                <p>{x.before}</p>
                <small>TRY</small>
                <p>{x.after}</p>
                <span>{x.why}</span>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                  <button type="button" className="sim-timer-btn" onClick={() => void copyBullet(i, x.after)}>
                    <Copy size={12} /> {copiedIdx === i ? "Copied" : "Copy bullet"}
                  </button>
                  <button
                    type="button"
                    className="sim-timer-btn"
                    disabled={Boolean(savedRewrites[i])}
                    onClick={() => void saveBulletToMemory(i, x)}
                  >
                    {savedRewrites[i] ? (
                      <>
                        <Check size={12} color="var(--emerald)" /> Saved to Memory
                      </>
                    ) : (
                      <>
                        <BookmarkPlus size={12} /> Save to Career Memory
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
          {Array.isArray(result.keywords) && result.keywords.length > 0 && (
            <>
              <div className="skill-chips">
                {result.keywords.map((k: string) => (
                  <span key={k}>{k}</span>
                ))}
              </div>
              {keywordGapQuery && (
                <div style={{ marginTop: 14 }}>
                  <Link href={`/roadmap?gap=${encodeURIComponent(keywordGapQuery)}`} className="quiet-link">
                    Build a 7-day plan for these keywords <ArrowRight size={13} />
                  </Link>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

export function GoalsTool() {
  const [goals, setGoals] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Get a job");
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const r = await fetch("/api/goals");
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error();
      setGoals(Array.isArray(d.goals) ? d.goals : []);
    } catch {
      setError("We couldn’t load your goals. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function add() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not add goal");
      setGoals((current) => [d.goal, ...current]);
      setTitle("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add goal");
    } finally {
      setBusy(false);
    }
  }

  async function update(g: any) {
    setUpdating(g.id);
    setError("");
    try {
      const progress = Math.min(100, (g.progress || 0) + 10);
      const r = await fetch("/api/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: g.id, progress }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || "Could not update goal");
      setGoals((current) => current.map((x) => (x.id === g.id ? d.goal : x)));
    } catch {
      setError("We couldn’t update that goal. Please try again.");
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="tool-layout">
      <section className="tool-intro">
        <div className="tool-icon">
          <Target size={20} />
        </div>
        <div className="eyebrow">CAREERNOVA · GOALS</div>
        <h1>Make the thing you want easier to reach.</h1>
        <p>Keep the direction visible. Update progress when you take a meaningful step.</p>
      </section>
      <div className="tool-card">
        <h2 className="goal-form-title">Add a career goal</h2>
        <label className="field">
          What are you working toward?
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Land my first product design role" />
        </label>
        <label className="field">
          Goal type
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {["Get a job", "Career switch", "Promotion", "Start a company", "Other"].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
            <button type="button" className="button button-secondary" onClick={load}>
              Retry
            </button>
          </p>
        )}
        <button className="button button-primary tool-submit" disabled={busy || title.trim().length < 2} onClick={add}>
          Add goal <ArrowRight size={14} />
        </button>
      </div>
      <section className="result-card">
        <h2>Your goals</h2>
        {loading ? (
          <p role="status">Loading goals…</p>
        ) : !goals.length ? (
          <p>Your goals will show up here. Start with one outcome that would make the next year feel meaningful.</p>
        ) : (
          goals.map((g) => (
            <article className="goal-row" key={g.id}>
              <div className="goal-row-head">
                <div>
                  <span className="tag">{g.category}</span>
                  <h3>{g.title}</h3>
                </div>
                <b>{g.progress}%</b>
              </div>
              <ScoreLine label="Progress" value={g.progress} />
              <button className="goal-step" onClick={() => update(g)} disabled={g.progress >= 100 || updating === g.id}>
                {updating === g.id ? "Saving…" : g.progress >= 100 ? "Complete" : "Mark a step done"} <ArrowRight size={13} />
              </button>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
