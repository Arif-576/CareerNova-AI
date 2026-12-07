"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, LoaderCircle } from "lucide-react";
import { trackProductEvent } from "@/lib/analytics";

const steps = ["About you", "Where you are", "Where you’re going"];

export default function Onboarding() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    age: "",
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

  useEffect(() => {
    let cancelled = false;
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled) return;
        const p = d?.profile;
        if (p?.display_name && p?.dream_career) {
          router.replace("/dashboard");
          return;
        }
        if (p?.display_name) {
          setForm((prev) => ({
            ...prev,
            name: String(p.display_name || ""),
            country: String(p.country || ""),
            education: String(p.education || ""),
            currentRole: String(p.current_role || ""),
            experience: String(p.experience || ""),
            dreamCareer: String(p.dream_career || ""),
          }));
        }
        setChecking(false);
      })
      .catch(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const update = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  function advance() {
    if (step === 0 && !form.name.trim()) {
      setError("Add your name before continuing.");
      return;
    }
    setError("");
    trackProductEvent("onboarding_step_completed", "/onboarding", "onboarding", step + 1);
    setStep(step + 1);
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          age: form.age ? Number(form.age) : null,
          skills: form.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          interests: form.interests
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          weeklyHours: Number(form.weeklyHours) || 5,
        }),
      });
      if (!r.ok) {
        let msg = "Could not save your profile";
        try {
          const d = await r.json();
          if (d?.error) msg = d.error;
        } catch {}
        throw new Error(msg);
      }
      const referralCode = new URLSearchParams(location.search).get("ref");
      if (referralCode) {
        await fetch("/api/referrals/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: referralCode }),
        });
      }
      window.location.href = "/dashboard";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (checking) {
    return (
      <div className="onboarding" style={{ justifyContent: "center" }}>
        <div className="loading-state" role="status">
          <LoaderCircle className="spin" /> Loading your workspace…
        </div>
      </div>
    );
  }

  return (
    <div className="onboarding">
      <Link className="brand" href="/">
        <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
      </Link>
      <div className="onboard-card">
        <div className="onboard-progress">
          {steps.map((s, i) => (
            <div className={`progress-step ${i <= step ? "current" : ""}`} key={s}>
              <span>{i < step ? <Check size={13} /> : i + 1}</span>
              {s}
            </div>
          ))}
        </div>
        <div className="eyebrow">LET’S MAKE THIS YOURS · STEP {step + 1} OF 3</div>
        <h1>
          {["First, a little about you.", "Tell us where you are today.", "Now, where would you like to go?"][step]}
        </h1>
        <p className="onboard-lede">
          {
            [
              "A bit of context helps Nova meet you where you are.",
              "There’s no perfect starting point. We’ll work with what you have.",
              "Big dreams welcome. We’ll turn yours into a plan.",
            ][step]
          }
        </p>

        {step === 0 ? (
          <div className="form-grid">
            <Field label="What should we call you?" name="name" placeholder="Your name" value={form.name} onChange={update} />
            <Field label="Where are you based? (optional)" name="country" placeholder="Country" value={form.country} onChange={update} />
            <label className="field full-field">
              Highest education (optional)
              <select name="education" value={form.education} onChange={update}>
                <option value="">Choose one</option>
                {["High school", "Some college", "Bachelor’s degree", "Master’s degree", "Doctorate", "Bootcamp / professional training", "Other"].map(
                  (x) => (
                    <option key={x}>{x}</option>
                  ),
                )}
              </select>
            </label>
          </div>
        ) : step === 1 ? (
          <div className="form-grid">
            <Field
              label="What do you do now? (optional)"
              name="currentRole"
              placeholder="e.g. Marketing coordinator, student"
              value={form.currentRole}
              onChange={update}
            />
            <Field
              label="Years of experience (optional)"
              name="experience"
              placeholder="e.g. 2 years, just starting"
              value={form.experience}
              onChange={update}
            />
            <label className="field full-field">
              Skills you already have <small>Optional · separate skills with a comma</small>
              <textarea name="skills" placeholder="Writing, Figma, customer research…" value={form.skills} onChange={update} />
            </label>
          </div>
        ) : (
          <div className="form-grid">
            <label className="field full-field">
              What career are you curious about?
              <input
                name="dreamCareer"
                placeholder="e.g. Product designer at a mission-led company"
                value={form.dreamCareer}
                onChange={update}
              />
            </label>
            <label className="field full-field">
              What gives you energy? <small>Interests, causes, the kind of problems you like</small>
              <textarea
                name="interests"
                placeholder="Making complex things feel simple, mentoring others…"
                value={form.interests}
                onChange={update}
              />
            </label>
            <label className="field full-field">
              Time you can invest each week
              <select name="weeklyHours" value={form.weeklyHours} onChange={update}>
                <option value="2">1–2 hours</option>
                <option value="5">3–5 hours</option>
                <option value="8">6–8 hours</option>
                <option value="12">9+ hours</option>
              </select>
            </label>
          </div>
        )}

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <div className="onboard-controls">
          {step > 0 ? (
            <button
              className="button button-back"
              onClick={() => {
                setError("");
                setStep(step - 1);
              }}
            >
              <ArrowLeft size={15} /> Back
            </button>
          ) : (
            <span />
          )}
          {step < 2 ? (
            <button className="button button-primary" onClick={advance}>
              {step === 1 ? "Skip optional details" : "Continue"} <ArrowRight size={15} />
            </button>
          ) : (
            <button
              className="button button-primary"
              disabled={busy || !form.name.trim() || !form.dreamCareer.trim()}
              onClick={submit}
            >
              {busy ? "Saving…" : "Build my plan"} <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
      <p className="onboard-foot">
        We log page views and key feature use to improve CareerNova. Personal profile content is not included in usage analytics.
      </p>
    </div>
  );
}

function Field(p: {
  label: string;
  name: string;
  placeholder: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="field">
      {p.label}
      <input name={p.name} placeholder={p.placeholder} value={p.value} onChange={p.onChange} />
    </label>
  );
}
