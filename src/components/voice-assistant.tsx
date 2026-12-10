"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LoaderCircle, Mic, MicOff, Send, Volume2, VolumeX, X } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { NovaAvatar } from "@/components/nova-avatar";

type VoiceMessage = {
  id: string;
  role: "user" | "nova";
  text: string;
  confidenceLevel?: string;
  timeRequired?: string;
  nextSteps?: string[];
  recommendations?: {
    category?: string;
    title?: string;
    why?: string;
    hiringImpact?: string;
    timeRequired?: string;
    confidenceLevel?: string;
    nextAction?: string;
  }[];
  routeHref?: string;
  routeLabel?: string;
};

function detectVoiceRoute(text: string): { href: string; label: string } | null {
  const lower = text.trim().toLowerCase();
  if (/^(open|go to|show|take me to)\s+(dashboard|home|overview)/i.test(lower)) {
    return { href: "/dashboard", label: "Open Overview" };
  }
  if (/(search|find|discover|show)\s+(?:me\s+)?(.*\bjobs?\b|.*\broles?\b)/i.test(lower) || /\bremote\s+jobs?\b/i.test(lower)) {
    const isRemote = /\bremote\b/i.test(lower);
    const cleaned = lower
      .replace(/^(search|find|discover|show)\s+(?:me\s+)?/i, "")
      .replace(/\b(remote|jobs?|roles?|for|openings?)\b/gi, " ")
      .replace(/\s+/g, " ")
      .trim();
    const params = new URLSearchParams({ discover: "1" });
    if (isRemote) params.set("remote", "1");
    if (cleaned) params.set("q", cleaned);
    return { href: `/applications?${params.toString()}`, label: "View matching jobs" };
  }
  if (/^(open|go to|show)\s+(roadmap|plan)/i.test(lower)) return { href: "/roadmap", label: "Open My Roadmap" };
  if (/^(open|go to|show)\s+(resume|cv)/i.test(lower)) return { href: "/resume", label: "Open Resume Studio" };
  if (/^(open|go to|start)\s+(interview|mock|practice)/i.test(lower)) return { href: "/interview", label: "Open Interview Simulator" };
  if (/^(open|go to|show)\s+(learning|courses|library)/i.test(lower)) return { href: "/learning", label: "Open Learning Hub" };
  if (/^(open|go to|show)\s+(profile|settings|account)/i.test(lower)) return { href: "/profile", label: "Open Profile & Settings" };
  if (/^(open|go to|start)\s+(onboarding|setup)/i.test(lower)) return { href: "/onboarding", label: "Open Onboarding" };
  return null;
}

export function VoiceAssistant({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const { lang, t, speechLocale } = useLanguage();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const recRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      setVoiceSupported(Boolean(SR));
    }
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  function speakText(text: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = speechLocale;
      utter.rate = 0.98;
      window.speechSynthesis.speak(utter);
    } catch {}
  }

  function stopListening() {
    try {
      recRef.current?.stop();
    } catch {}
    setListening(false);
  }

  function startListening() {
    setError("");
    if (!voiceSupported) {
      setOpen(true);
      setError(t("voice.notSupported"));
      return;
    }
    if (listening) {
      stopListening();
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    setOpen(true);
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = speechLocale;
    let finalTranscript = "";

    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalTranscript += piece + " ";
        } else {
          interim += piece;
        }
      }
      setDraft((finalTranscript || interim).trim());
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => {
      setListening(false);
      const spoken = finalTranscript.trim();
      if (spoken.length >= 2) {
        void sendVoiceQuery(spoken);
      }
    };
    recRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  async function sendVoiceQuery(overrideText?: string) {
    const query = (overrideText ?? draft).trim();
    if (query.length < 2) return;
    setDraft("");
    setError("");

    const matchedRoute = detectVoiceRoute(query);
    const userMsg: VoiceMessage = { id: `u-${Date.now()}`, role: "user", text: query };

    if (matchedRoute) {
      const replyText = `${matchedRoute.label}: ${query}`;
      const novaMsg: VoiceMessage = {
        id: `n-${Date.now()}`,
        role: "nova",
        text: replyText,
        routeHref: matchedRoute.href,
        routeLabel: matchedRoute.label,
      };
      setMessages((prev) => [...prev, userMsg, novaMsg]);
      if (autoSpeak) speakText(replyText);
      router.push(matchedRoute.href);
      return;
    }

    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);
    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "coach", tone: "coach", input: query, lang }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Could not reach Nova AI.");
      const reply = String(d.result?.response || "Let us break that down into one clear next action.");
      const steps = Array.isArray(d.result?.nextSteps) ? d.result.nextSteps.slice(0, 3) : [];
      const recs = Array.isArray(d.result?.recommendations) ? d.result.recommendations.slice(0, 2) : [];
      setMessages((prev) => [
        ...prev,
        {
          id: `n-${Date.now()}`,
          role: "nova",
          text: reply,
          confidenceLevel: d.result?.confidenceLevel,
          timeRequired: d.result?.timeRequired,
          nextSteps: steps,
          recommendations: recs,
        },
      ]);
      if (autoSpeak) speakText(reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach Nova AI.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`voice-trigger ${listening ? "listening" : ""}`}
        aria-label={t("voice.title")}
        title={t("voice.title")}
      >
        {listening ? <MicOff size={15} /> : <Mic size={15} />}
        {!compact && <span className="voice-trigger-label">{t("voice.tapSpeak")}</span>}
      </button>

      {open && (
        <div
          className="cmdk-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t("voice.title")}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              stopListening();
              setOpen(false);
            }
          }}
        >
          <div className="cmdk-dialog" style={{ maxWidth: 540 }}>
            <div className="cmdk-input-row" style={{ justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <NovaAvatar size={32} />
                <div>
                  <strong style={{ fontSize: 14, color: "var(--ink)", display: "block" }}>{t("voice.title")}</strong>
                  <small style={{ fontSize: 11, color: "var(--muted)" }}>{speechLocale}</small>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  className="cmdk-close"
                  onClick={() => {
                    const next = !autoSpeak;
                    setAutoSpeak(next);
                    if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                      window.speechSynthesis.cancel();
                    }
                  }}
                  aria-label={autoSpeak ? "Mute voice replies" : "Read voice replies aloud"}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  {autoSpeak ? <Volume2 size={13} /> : <VolumeX size={13} />}
                  {autoSpeak ? "Audio on" : "Muted"}
                </button>
                <button
                  type="button"
                  className="cmdk-close"
                  onClick={() => {
                    stopListening();
                    setOpen(false);
                  }}
                  aria-label="Close voice assistant"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="cmdk-body" style={{ padding: 14, display: "grid", gap: 12 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={startListening}
                  className="button button-primary"
                  style={{
                    minHeight: 40,
                    padding: "0 16px",
                    background: listening ? "var(--rose)" : undefined,
                  }}
                >
                  {listening ? <MicOff size={15} /> : <Mic size={15} />}
                  {listening ? t("voice.listening") : t("voice.tapSpeak")}
                </button>
                {!messages.length && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {[
                      "What should I focus on today?",
                      "Find remote React jobs",
                      "Open interview simulator",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="plain-close"
                        style={{ fontSize: 12 }}
                        onClick={() => void sendVoiceQuery(prompt)}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <p className="form-error" role="alert" style={{ margin: 0 }}>
                  {error}
                </p>
              )}

              {messages.length > 0 && (
                <div style={{ display: "grid", gap: 10, maxHeight: 280, overflowY: "auto" }}>
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: m.role === "user" ? "var(--glass-soft)" : "var(--glass-tint)",
                        border: m.role === "user" ? "1px solid var(--border-glass)" : "1px solid var(--border-accent)",
                        fontSize: 13,
                        color: "var(--ink)",
                        lineHeight: 1.55,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                        <strong style={{ fontSize: 11, letterSpacing: ".5px", color: m.role === "user" ? "var(--muted)" : "var(--blue)" }}>
                          {m.role === "user" ? "YOU" : "NOVA AI"}
                        </strong>
                        {m.role === "nova" && (
                          <button
                            type="button"
                            onClick={() => speakText(m.text)}
                            style={{ border: 0, background: "transparent", color: "var(--blue)", fontSize: 11, fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}
                          >
                            <Volume2 size={12} /> {t("voice.speakReply")}
                          </button>
                        )}
                      </div>
                      <p style={{ margin: 0 }}>{m.text}</p>
                      {(m.timeRequired || m.confidenceLevel) && (
                        <div className="mentor-rec-badges" style={{ marginTop: 6 }}>
                          {m.timeRequired && <span className="mentor-meta-tag">Time: {m.timeRequired}</span>}
                          {m.confidenceLevel && <span className="mentor-meta-tag confidence">Confidence: {m.confidenceLevel}</span>}
                        </div>
                      )}
                      {m.nextSteps && m.nextSteps.length > 0 && (
                        <ul style={{ margin: "8px 0 0", paddingLeft: 18, color: "var(--body)" }}>
                          {m.nextSteps.map((s, idx) => (
                            <li key={idx}>{s}</li>
                          ))}
                        </ul>
                      )}
                      {m.recommendations && m.recommendations.length > 0 && (
                        <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                          {m.recommendations.map((rec, idx) => (
                            <div
                              key={idx}
                              style={{
                                padding: "7px 9px",
                                borderRadius: 8,
                                background: "var(--glass-surface-strong)",
                                border: "1px solid var(--border-glass)",
                                fontSize: 12,
                                lineHeight: 1.45,
                              }}
                            >
                              <div style={{ display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap", marginBottom: 3 }}>
                                <strong style={{ color: "var(--blue)" }}>{rec.title}</strong>
                                {rec.confidenceLevel && (
                                  <span style={{ color: "var(--success-text)", fontWeight: 700, fontSize: 11 }}>{rec.confidenceLevel}</span>
                                )}
                              </div>
                              {rec.why && <span style={{ display: "block", color: "var(--body)" }}>Why selected: {rec.why}</span>}
                              {rec.hiringImpact && (
                                <span style={{ display: "block", color: "var(--muted)" }}>Expected impact: {rec.hiringImpact}</span>
                              )}
                              {rec.timeRequired && (
                                <span style={{ display: "block", color: "var(--muted)" }}>Time required: {rec.timeRequired}</span>
                              )}
                              {rec.nextAction && (
                                <span style={{ display: "block", color: "var(--ink)", fontWeight: 600 }}>Next action: {rec.nextAction}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      {m.routeHref && (
                        <button
                          type="button"
                          className="quiet-link"
                          style={{ border: 0, background: "transparent", padding: 0, marginTop: 8, cursor: "pointer" }}
                          onClick={() => {
                            setOpen(false);
                            router.push(m.routeHref!);
                          }}
                        >
                          {m.routeLabel} <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendVoiceQuery();
                }}
                style={{ display: "flex", gap: 8 }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t("voice.askPlaceholder")}
                  aria-label={t("voice.askPlaceholder")}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    height: 40,
                    border: "1px solid var(--input-border)",
                    borderRadius: 8,
                    padding: "0 12px",
                    fontSize: 13,
                    color: "var(--ink)",
                    background: "var(--input-bg)",
                  }}
                />
                <button type="submit" className="button button-primary" disabled={busy || draft.trim().length < 2} style={{ minHeight: 40, padding: "0 14px" }}>
                  {busy ? <LoaderCircle className="spin" size={14} /> : <Send size={14} />}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
