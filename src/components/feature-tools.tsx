"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  LoaderCircle,
  Map,
  Mic2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  UploadCloud,
} from "lucide-react";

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

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function CoachTool({ mode }: { mode: Mode }) {
  const [input, setInput] = useState("");
  const [role, setRole] = useState("coach");
  const [questionType, setQuestionType] = useState<keyof typeof interviewQuestions>("behavioral");
  const [simRole, setSimRole] = useState("");
  const [difficulty, setDifficulty] = useState<"Foundational" | "Intermediate" | "Senior">("Intermediate");
  const [activeQuestion, setActiveQuestion] = useState(interviewQuestions.behavioral[0]);
  const [customQuestion, setCustomQuestion] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [rounds, setRounds] = useState<SimulatorRound[]>([]);
  const [memoryCues, setMemoryCues] = useState<MemoryCue[]>([]);
  const [horizon, setHorizon] = useState("90 days");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState("");
  const answerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (mode !== "interview") return;
    let cancelled = false;
    fetch("/api/career-os")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && Array.isArray(d?.memories)) {
          setMemoryCues(d.memories.slice(0, 6));
        }
      })
      .catch(() => {});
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
    analysis: "Career clarity, grounded in you.",
    matches: "Find paths that fit your kind of ambition.",
    roadmap: "A plan you can actually make progress on.",
    interview: "Practice rounds that build real composure.",
    coach: "A good place to think out loud.",
  }[mode];

  function handleCategoryChange(nextCat: keyof typeof interviewQuestions) {
    setQuestionType(nextCat);
    setCustomQuestion(false);
    setActiveQuestion(interviewQuestions[nextCat][0]);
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
        <div className="eyebrow">CAREERNOVA · {mode === "interview" ? "INTERVIEW SIMULATOR" : mode.toUpperCase()}</div>
        <h1>{title}</h1>
        <p>
          {mode === "interview"
            ? "Run timed interview rounds, pull real proof from your Career Memory, and answer live follow-ups."
            : "Thoughtful guidance informed by your goals and context. The more you share, the more useful it gets."}
        </p>
      </section>

      <div className="tool-card">
        <div className="tool-card-top">
          <span>
            <Sparkles size={14} /> {mode === "interview" ? "SIMULATOR SESSION" : "LET’S GET SPECIFIC"}
          </span>
          <span className="privacy-label">Private to your account</span>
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
                      border: "1px solid #cbd5e1",
                      borderRadius: 7,
                      padding: "8px 10px",
                      font: "600 14px Manrope, sans-serif",
                      color: "#0f172a",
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
                </div>
              </div>

              <div className="sim-timer" aria-label="Answer timer">
                <Clock size={15} color={elapsedSec > 135 ? "#b45309" : "#475569"} />
                <span className="sim-timer-readout" style={{ color: elapsedSec > 135 ? "#b45309" : "#0f172a" }}>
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
                <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 6 }}>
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
          {mode === "interview" ? "Your response" : "Tell us a little about your situation"}
          <small>
            {mode === "interview"
              ? "Aim for a 60–120 second STAR answer: Situation, Task, Action, and measurable Result."
              : "A specific goal, something that feels stuck, or a role you’re considering."}
          </small>
          <textarea
            ref={answerRef}
            rows={6}
            maxLength={12000}
            placeholder={
              mode === "analysis"
                ? "Share your skills, experience, and the kind of work you want to do…"
                : mode === "matches"
                  ? "What are you good at, what work energizes you, and what do you want next?…"
                  : mode === "roadmap"
                    ? "What role or milestone are you working toward? Include your current experience and constraints…"
                    : mode === "interview"
                      ? "I was leading… The challenge was… I decided to… The measurable result was…"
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
              <LoaderCircle className="spin" size={15} /> Evaluating…
            </>
          ) : (
            <>
              <Sparkles size={15} />
              {mode === "interview" ? "Submit round for scoring" : "Get my guidance"}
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
                <p style={{ fontSize: 13, color: "#475569", margin: "0 0 12px" }}>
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
                <p style={{ fontSize: 14, color: "#1e293b", lineHeight: 1.65 }}>{r.feedback}</p>
                <ResultList title="What worked" items={r.whatWorked} />
                <ResultList title="Try next time" items={r.improve} />
                {r.strongerExample && (
                  <div className="example-answer">
                    <b>A stronger shape</b>
                    <p>{r.strongerExample}</p>
                  </div>
                )}
                {r.followUp && (
                  <div className="follow-up">
                    <b>Interviewer follow-up</b>
                    <p>{r.followUp}</p>
                    <div className="sim-followup-bar">
                      <span style={{ fontSize: 12, color: "#475569" }}>Ready to handle this probing question live?</span>
                      <button type="button" className="button button-secondary" onClick={() => startFollowUp(r.followUp)}>
                        Answer follow-up in next round <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        result && <Result mode={mode} result={result} />
      )}
    </div>
  );
}

function Icon({ mode }: { mode: Mode }) {
  const P = { analysis: Compass, matches: Target, roadmap: Map, interview: Mic2, coach: Sparkles }[mode];
  return <P size={20} />;
}

function Result({ mode, result: r }: { mode: Mode; result: Record<string, any> }) {
  if (mode === "analysis")
    return (
      <section className="result-card">
        <h2>Your career snapshot</h2>
        <p>{r.summary}</p>
        <ScoreLine label="Career readiness" value={r.careerReadiness} />
        <ResultList title="Your strengths" items={r.strengths} />
        <ResultList title="Skills to build" items={r.gaps} />
        <ResultList title="Opportunities" items={r.opportunities} />
        <ResultList title="Risks to plan for" items={r.risks} />
        <ResultActions items={(Array.isArray(r.actions) ? r.actions : []).map((a: any) => `${a.title} — ${a.reason}`)} />
      </section>
    );
  if (mode === "matches")
    return (
      <section className="result-card">
        <h2>Paths to explore</h2>
        <p>These are hypotheses to investigate, not promises. Validate fit through conversations and small experiments.</p>
        {(Array.isArray(r.matches) ? r.matches : []).map((m: any) => (
          <article className="match-result" key={m.title}>
            <div className="match-result-head">
              <div>
                <h3>{m.title}</h3>
                <span>
                  {m.difficulty} to enter · {m.salary}
                </span>
              </div>
              <strong>
                {m.score}%<small>fit</small>
              </strong>
            </div>
            <p>{m.description}</p>
            <div className="skill-chips">
              {(Array.isArray(m.skills) ? m.skills : []).map((s: string) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </article>
        ))}
      </section>
    );
  if (mode === "roadmap")
    return (
      <section className="result-card">
        <h2>{r.horizon || "Your roadmap"}</h2>
        <p>{r.goal}</p>
        {(Array.isArray(r.milestones) ? r.milestones : []).map((m: any) => (
          <article className="milestone" key={m.title}>
            <div className="milestone-dot" />
            <div>
              <span>{m.period}</span>
              <h3>{m.title}</h3>
              <p>{m.why}</p>
              <ul>
                {(Array.isArray(m.tasks) ? m.tasks : []).map((t: any) => (
                  <li key={t.title}>
                    <CheckCircle2 size={14} />
                    <div>
                      <b>{t.title}</b>
                      <small>
                        {t.description} · {t.minutes} min
                      </small>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
        <div className="first-step">
          <b>Start here</b>
          <p>{r.firstStep}</p>
        </div>
      </section>
    );
  return (
    <section className="result-card">
      <h2>A thought from Nova</h2>
      <p className="coach-response">{r.response}</p>
      <ResultList title="A few next steps" items={r.nextSteps} />
      <div className="follow-up">
        <b>To keep going</b>
        <p>{r.oneQuestion}</p>
      </div>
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
  const [file, setFile] = useState<File | null>(null);
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);

  const go = async () => {
    if (!file) {
      setError("Choose a resume file first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("targetRole", role);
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

  return (
    <div className="tool-layout">
      <section className="tool-intro">
        <div className="tool-icon">
          <UploadCloud size={20} />
        </div>
        <div className="eyebrow">CAREERNOVA · RESUME STUDIO</div>
        <h1>Your experience deserves to read clearly.</h1>
        <p>Get specific, role-aware feedback on clarity, relevance, and how your impact comes through.</p>
      </section>
      <div className="tool-card">
        <label className="field">
          Target role <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Product designer" />
        </label>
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
        {error && <p className="form-error">{error}</p>}
        <button className="button button-primary tool-submit" disabled={busy} onClick={go}>
          {busy ? (
            <>
              <LoaderCircle className="spin" size={15} /> Reviewing…
            </>
          ) : (
            <>
              Review my resume <ArrowRight size={14} />
            </>
          )}
        </button>
      </div>
      {result && (
        <section className="result-card">
          <h2>Your resume review</h2>
          <p>{result.summary}</p>
          {[
            ["ATS", result.atsScore],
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
              </article>
            ))}
          </div>
          <div className="skill-chips">
            {(Array.isArray(result.keywords) ? result.keywords : []).map((k: string) => (
              <span key={k}>{k}</span>
            ))}
          </div>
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
