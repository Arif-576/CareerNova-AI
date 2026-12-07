"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Compass,
  LoaderCircle,
  MessageSquare,
  Star,
  X,
} from "lucide-react";
import { trackProductEvent } from "@/lib/analytics";

type SuccessData = {
  steps: { key: string; title: string; href: string; done: boolean }[];
  activeDays: number;
  lastActive: string | null;
  risk: string;
  streakMessage: string;
};

export function ActivationChecklist() {
  const [data, setData] = useState<SuccessData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/success");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load your first-week plan.");
      setData(result);
    } catch {
      setError("We couldn’t load your setup progress. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <section className="activation-card activation-loading" role="status">
        <LoaderCircle className="spin" size={14} /> Loading your first-week plan…
      </section>
    );
  }

  if (error) {
    return (
      <section className="activation-card" aria-label="First-week setup">
        <div className="activation-head">
          <div>
            <span className="eyebrow">FIRST-WEEK SETUP</span>
            <h2>Your setup progress is temporarily unavailable.</h2>
            <p role="alert">{error}</p>
          </div>
        </div>
        <button className="button button-secondary" onClick={() => void load()}>
          Try again <ArrowRight size={13} />
        </button>
      </section>
    );
  }

  if (!data) return null;
  const complete = data.steps.filter((step) => step.done).length;
  if (complete === data.steps.length) return null;

  return (
    <section className="activation-card">
      <div className="activation-head">
        <div>
          <span className="eyebrow">FIRST-WEEK SETUP</span>
          <h2>Build your career workspace</h2>
          <p>{complete} of {data.steps.length} useful first steps done. Complete them at your own pace.</p>
        </div>
        <div className="activation-count" aria-label={`${complete} of ${data.steps.length} complete`}>
          {complete}/{data.steps.length}
        </div>
      </div>
      <div className="activation-steps">
        {data.steps.map((step) => (
          <Link href={step.href} key={step.key} className={`activation-step ${step.done ? "done" : ""}`}>
            <span>{step.done ? <Check size={13} /> : <i />}</span>
            <b>{step.title}</b>
            <ArrowRight size={13} />
          </Link>
        ))}
      </div>
      <div className="activation-foot">
        <span className={`health-dot ${data.risk}`} />
        {data.streakMessage}
        {data.lastActive ? ` · Last active ${new Date(data.lastActive).toLocaleDateString()}` : ""}
      </div>
    </section>
  );
}

const tourItems = [
  {
    title: "Start with one live role",
    body: "Save a job you are genuinely considering. The application record becomes the anchor for fit review, next actions, and eventual outcomes.",
    href: "/applications",
    label: "Track a role",
  },
  {
    title: "Make the next action small",
    body: "Your daily missions use saved roles and follow-ups to suggest concrete actions. Mark what you complete so weekly progress stays honest.",
    href: "/dashboard",
    label: "See today’s missions",
  },
  {
    title: "Keep the context",
    body: "Save career evidence and interview stories once. Link practice to actual interview stages to learn what is working across a search.",
    href: "/career-os",
    label: "Open career memory",
  },
];

export function ProductTour() {
  const [ready, setReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [step, setStep] = useState(0);
  const startTracked = useRef(false);

  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    const complete = localStorage.getItem("careernova-tour-v1") === "done";
    setReady(complete);
    setMounted(true);
    if (!complete) trackProductEvent("feature_used", "/dashboard", "product_tour_started");
  }, []);

  function finish(outcome: "completed" | "skipped") {
    localStorage.setItem("careernova-tour-v1", "done");
    trackProductEvent("feature_used", "/dashboard", `product_tour_${outcome}`);
    setReady(true);
  }

  if (!mounted || ready) return null;
  const item = tourItems[step];

  return (
    <div
      className="tour-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-title"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          finish("skipped");
          return;
        }
        if (event.key === "Tab") {
          const nodes = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              "a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)",
            ),
          ).filter((node) => node.offsetParent !== null);
          const first = nodes[0];
          const last = nodes[nodes.length - 1];
          if (!first) return;
          if (event.shiftKey && (document.activeElement === first || !event.currentTarget.contains(document.activeElement))) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && (document.activeElement === last || !event.currentTarget.contains(document.activeElement))) {
            event.preventDefault();
            first.focus();
          }
        }
      }}
    >
      <section className="tour-card">
        <button className="tour-close" onClick={() => finish("skipped")} aria-label="Close product tour">
          <X size={16} />
        </button>
        <span className="tour-icon"><Compass size={18} /></span>
        <div className="eyebrow">A QUICK TOUR · {step + 1} OF {tourItems.length}</div>
        <h2 id="tour-title" tabIndex={-1} autoFocus>{item.title}</h2>
        <p>{item.body}</p>
        <div className="tour-actions">
          <button className="button button-back" onClick={() => finish("skipped")}>Skip tour</button>
          <Link
            className="button button-primary"
            href={item.href}
            onClick={() => finish(step === tourItems.length - 1 ? "completed" : "skipped")}
          >
            {item.label}<ArrowRight size={13} />
          </Link>
        </div>
        <div className="tour-dots" aria-label={`Step ${step + 1} of ${tourItems.length}`}>
          {tourItems.map((tourItem, index) => (
            <i key={tourItem.title} className={index === step ? "active" : ""} />
          ))}
        </div>
        {step < tourItems.length - 1 && (
          <button className="tour-next" onClick={() => setStep(step + 1)}>
            Next step <ArrowRight size={12} />
          </button>
        )}
      </section>
    </div>
  );
}

export function FeedbackCard() {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState("job_search");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");

  async function submit() {
    setStatus("Sending…");
    try {
      const response = await fetch("/api/product-events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "feedback", rating, category, message, route: location.pathname }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setStatus("Thanks — your feedback is saved.");
      setMessage("");
      setRating(0);
    } catch {
      setStatus("Could not send feedback. Please try again.");
    }
  }

  return (
    <section className="feedback-card">
      <div>
        <span className="feedback-icon"><MessageSquare size={15} /></span>
        <b>Help us make this useful</b>
        <p>What is helping your search? What is getting in the way?</p>
      </div>
      <button className="button feedback-open" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "Close" : "Share feedback"}
      </button>
      {open && (
        <div className="feedback-form">
          <label className="field">
            What is this about?
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="onboarding">Getting started</option>
              <option value="job_search">Job search</option>
              <option value="interview">Interview practice</option>
              <option value="networking">Networking</option>
              <option value="other">Other</option>
            </select>
          </label>
          <div className="rating-select" role="group" aria-label="Rate CareerNova from 1 to 5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                aria-label={`${value} out of 5`}
                aria-pressed={rating === value}
                className={value <= rating ? "chosen" : ""}
                onClick={() => setRating(value)}
                key={value}
              >
                <Star size={17} fill={value <= rating ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <label className="field">
            Your note
            <textarea
              value={message}
              maxLength={2000}
              rows={3}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="A specific moment or missing step helps most."
            />
          </label>
          <small>Feedback is linked to your account for support and may be reviewed by CareerNova admins. Please leave out sensitive personal details.</small>
          <button className="button button-primary" onClick={submit} disabled={!rating || status === "Sending…"}>
            Send feedback <ArrowRight size={13} />
          </button>
          {status && <span role="status">{status}</span>}
        </div>
      )}
    </section>
  );
}
