"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Download,
  Globe,
  LoaderCircle,
  Lock,
  ShieldAlert,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-provider";
import { CloudSyncButton, useFirebaseCloud } from "@/components/firebase-provider";
import { deleteAllUserCloudData } from "@/lib/firestore-sync";

type Profile = {
  name: string;
  age: string;
  country: string;
  education: string;
  currentRole: string;
  experience: string;
  dreamCareer: string;
  skills: string;
  interests: string;
  weeklyHours: number;
};

const emptyProfile: Profile = {
  name: "",
  age: "",
  country: "",
  education: "",
  currentRole: "",
  experience: "",
  dreamCareer: "",
  skills: "",
  interests: "",
  weeklyHours: 5,
};

export default function Profile() {
  const router = useRouter();
  const { t } = useLanguage();
  const { user: cloudUser, signOutCloud } = useFirebaseCloud();
  const [form, setForm] = useState<Profile>(emptyProfile);
  const [privacy, setPrivacy] = useState({ aiTrainingOptOut: true, publicProfile: false });
  const [notifications, setNotifications] = useState({
    dailyMentorEmail: true,
    followUpReminders: true,
    weeklyReport: true,
  });
  const [busy, setBusy] = useState(false);
  const [parsingResume, setParsingResume] = useState(false);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [profileRes, acctRes] = await Promise.all([fetch("/api/profile"), fetch("/api/account")]);
      const text = await profileRes.text();
      let data: { error?: string; profile?: Record<string, unknown> } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }
      if (!profileRes.ok) throw new Error(data.error || "Could not load your profile.");
      const p = data.profile as Record<string, unknown> | undefined;
      if (p) {
        setForm({
          name: String(p.display_name || ""),
          age: p.age == null ? "" : String(p.age),
          country: String(p.country || ""),
          education: String(p.education || ""),
          currentRole: String(p.current_role || ""),
          experience: String(p.experience || ""),
          dreamCareer: String(p.dream_career || ""),
          skills: (Array.isArray(p.skills) ? p.skills : []).join(", "),
          interests: (Array.isArray(p.interests) ? p.interests : []).join(", "),
          weeklyHours: Number(p.weekly_hours) || 5,
        });
      }

      if (acctRes.ok) {
        const acct = await acctRes.json().catch(() => null);
        if (acct?.preferences?.privacySettings) setPrivacy(acct.preferences.privacySettings);
        if (acct?.preferences?.notificationSettings) setNotifications(acct.preferences.notificationSettings);
      }
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "We couldn’t load your profile. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function change(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
  }

  async function handleResumeUpload(file: File | null) {
    if (!file) return;
    setParsingResume(true);
    setError("");
    setMessage("");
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
      setMessage(`Extracted details from ${file.name}. Click "${t("prof.save")}" to keep changes.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Resume upload failed.");
    } finally {
      setParsingResume(false);
    }
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const [profRes, acctRes] = await Promise.all([
        fetch("/api/profile", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            name: form.name.trim(),
            dreamCareer: form.dreamCareer.trim(),
            age: form.age ? Number(form.age) : null,
            skills: form.skills
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean),
            interests: form.interests
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean),
            weeklyHours: Number(form.weeklyHours) || 5,
          }),
        }),
        fetch("/api/account", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            privacySettings: privacy,
            notificationSettings: notifications,
          }),
        }),
      ]);

      const text = await profRes.text();
      let data: { error?: string } = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = {};
      }
      if (!profRes.ok) throw new Error(data.error || "Unable to save. Retry.");
      if (!acctRes.ok) throw new Error("Unable to save preferences. Retry.");
      setMessage("Saved successfully · profile, privacy, and notification preferences updated.");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Unable to save. Retry.");
    } finally {
      setBusy(false);
    }
  }

  async function exportAllData() {
    setExporting(true);
    setError("");
    try {
      const res = await fetch("/api/account?export=1");
      if (!res.ok) throw new Error("Could not export data.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "careernova-export.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage("Downloaded careernova-export.json.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Data export failed.");
    } finally {
      setExporting(false);
    }
  }

  async function deleteAccount() {
    if (deleteConfirm.trim() !== "DELETE") return;
    setDeleting(true);
    setError("");
    try {
      if (cloudUser) {
        try {
          await deleteAllUserCloudData(cloudUser.uid);
        } catch {
          throw new Error("Unable to delete Cloud Save data. Please retry before deleting your account.");
        }
      }
      const res = await fetch("/api/account", { method: "DELETE" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "Unable to delete account. Please retry.");
      if (cloudUser) {
        await signOutCloud();
      }
      router.push("/");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to delete account. Please retry.");
      setDeleting(false);
    }
  }

  const fields: { label: string; name: keyof Profile; type?: string }[] = [
    { label: "Name", name: "name" },
    { label: "Age", name: "age", type: "number" },
    { label: "Country", name: "country" },
    { label: "Education", name: "education" },
    { label: "Current role", name: "currentRole" },
    { label: "Experience", name: "experience" },
    { label: "Dream career", name: "dreamCareer" },
    { label: "Skills, separated by commas", name: "skills" },
    { label: "Interests, separated by commas", name: "interests" },
  ];

  return (
    <div className="page-wrap">
      <header className="topbar">
        <div className="crumb">
          CAREERNOVA <span>›</span> {t("nav.profilePrefs").toUpperCase()}
        </div>
      </header>

      <section className="tool-intro profile-intro">
        <div className="eyebrow">YOUR PROFILE</div>
        <h1>{t("prof.title")}</h1>
        <p>{t("prof.subtitle")}</p>
      </section>

      <section className="tool-card profile-card" style={{ display: "grid", gap: 22 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap", paddingBottom: 14, borderBottom: "1px solid var(--border-glass)" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 16, color: "var(--ink)" }}>Resume, Theme &amp; {t("prof.language")}</h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
              Auto-fill details from your resume or switch your theme and Nova AI language anytime.
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <label
              className="button button-secondary"
              style={{ minHeight: 38, padding: "0 14px", fontSize: 13, cursor: parsingResume ? "wait" : "pointer" }}
            >
              <input
                type="file"
                accept=".pdf,.txt,.md,text/plain,application/pdf"
                disabled={parsingResume}
                style={{ display: "none" }}
                onChange={(e) => void handleResumeUpload(e.target.files?.[0] || null)}
              />
              {parsingResume ? <LoaderCircle className="spin" size={14} /> : <UploadCloud size={14} />}
              {parsingResume ? "Reading resume…" : t("prof.resumeUpload")}
            </label>
            <CloudSyncButton />
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>

        {loading ? (
          <div className="loading-state" role="status">
            <LoaderCircle className="spin" /> Loading your profile…
          </div>
        ) : (
          <form onSubmit={save} style={{ display: "grid", gap: 20 }}>
            <div className="profile-form-grid">
              {fields.map(({ label, name, type }) => (
                <label className="field" key={name}>
                  {label}
                  <input
                    name={name}
                    type={type || "text"}
                    value={form[name]}
                    onChange={change}
                    required={name === "name" || name === "dreamCareer"}
                    min={name === "age" ? 13 : undefined}
                    max={name === "age" ? 120 : undefined}
                    maxLength={
                      typeof form[name] === "string"
                        ? name === "skills" || name === "interests"
                          ? 3000
                          : 200
                        : undefined
                    }
                  />
                </label>
              ))}
              <label className="field">
                Hours per week
                <input name="weeklyHours" type="number" min={1} max={60} value={form.weeklyHours} onChange={change} required />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16, paddingTop: 12, borderTop: "1px solid var(--border-glass)" }}>
              <fieldset style={{ border: "1px solid var(--border-glass)", borderRadius: 12, padding: 14, margin: 0, background: "var(--glass-soft)" }}>
                <legend style={{ fontSize: 12, fontWeight: 700, color: "var(--ink)", padding: "0 6px", display: "flex", alignItems: "center", gap: 5 }}>
                  <Lock size={13} color="var(--blue)" /> {t("prof.privacy")}
                </legend>
                <div style={{ display: "grid", gap: 10, fontSize: 13, color: "var(--body)" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={privacy.aiTrainingOptOut}
                      onChange={(e) => setPrivacy((p) => ({ ...p, aiTrainingOptOut: e.target.checked }))}
                    />
                    Keep my resume and interview stories private (exclude from external training)
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={privacy.publicProfile}
                      onChange={(e) => setPrivacy((p) => ({ ...p, publicProfile: e.target.checked }))}
                    />
                    Allow shareable Career Snapshot summary link
                  </label>
                </div>
              </fieldset>

              <fieldset style={{ border: "1px solid var(--border-glass)", borderRadius: 12, padding: 14, margin: 0, background: "var(--glass-soft)" }}>
                <legend style={{ fontSize: 12, fontWeight: 700, color: "var(--ink)", padding: "0 6px", display: "flex", alignItems: "center", gap: 5 }}>
                  <Bell size={13} color="var(--blue)" /> {t("prof.notifications")}
                </legend>
                <div style={{ display: "grid", gap: 10, fontSize: 13, color: "var(--body)" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={notifications.dailyMentorEmail}
                      onChange={(e) => setNotifications((n) => ({ ...n, dailyMentorEmail: e.target.checked }))}
                    />
                    Daily mentor action digest
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={notifications.followUpReminders}
                      onChange={(e) => setNotifications((n) => ({ ...n, followUpReminders: e.target.checked }))}
                    />
                    Job &amp; network follow-up reminders
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={notifications.weeklyReport}
                      onChange={(e) => setNotifications((n) => ({ ...n, weeklyReport: e.target.checked }))}
                    />
                    Weekly Career Score &amp; progress report
                  </label>
                </div>
              </fieldset>
            </div>

            {error && (
              <p className="form-error" role="alert">
                {error}{" "}
                <button type="button" className="button button-secondary" onClick={load}>
                  Reload profile
                </button>
              </p>
            )}
            {message && (
              <p className="profile-message" role="status">
                {message}
              </p>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <button className="button button-primary tool-submit" style={{ marginTop: 0 }} type="submit" disabled={busy || !form.name.trim() || !form.dreamCareer.trim()}>
                {busy ? (
                  <>
                    <LoaderCircle className="spin" size={15} /> Saving...
                  </>
                ) : (
                  <>
                    {t("prof.save")} <ArrowRight size={14} />
                  </>
                )}
              </button>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" className="button button-secondary" onClick={() => void exportAllData()} disabled={exporting}>
                  <Download size={14} /> {exporting ? "Exporting…" : t("prof.exportData")}
                </button>
                <Link href="/sign-in" className="button button-secondary">
                  <Globe size={14} /> Password reset &amp; Google sign-in
                </Link>
              </div>
            </div>
          </form>
        )}

        <div style={{ border: "1px solid rgba(248,113,113,.38)", background: "rgba(220,38,38,.09)", borderRadius: 12, padding: 14, display: "grid", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 13, fontWeight: 700, color: "var(--rose)" }}>
            <ShieldAlert size={15} /> {t("prof.deleteAccount")}
          </div>
          <p style={{ margin: 0, fontSize: 12, color: "var(--body)", lineHeight: 1.5 }}>
            Permanently remove your profile, saved jobs, roadmaps, career memory, interview sessions{cloudUser ? ", and connected Cloud Save records" : ""}. Type <b>DELETE</b> to confirm.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm account deletion"
              style={{ height: 36, borderRadius: 7, border: "1px solid rgba(248,113,113,.5)", padding: "0 10px", fontSize: 13, color: "var(--ink)", background: "var(--input-bg)", width: 150 }}
            />
            <button
              type="button"
              className="button"
              style={{ minHeight: 36, padding: "0 14px", fontSize: 12, background: "#dc2626", color: "#fff", border: 0 }}
              disabled={deleting || deleteConfirm.trim() !== "DELETE"}
              onClick={() => void deleteAccount()}
            >
              <Trash2 size={13} /> {deleting ? "Deleting…" : t("prof.deleteAccount")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
