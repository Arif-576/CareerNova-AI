"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";

type Profile = { name: string; age: string; country: string; education: string; currentRole: string; experience: string; dreamCareer: string; skills: string; interests: string; weeklyHours: number };
const emptyProfile: Profile = { name: "", age: "", country: "", education: "", currentRole: "", experience: "", dreamCareer: "", skills: "", interests: "", weeklyHours: 5 };

export default function Profile() {
  const [form, setForm] = useState<Profile>(emptyProfile);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/profile");
      const text = await response.text();
      let data: { error?: string; profile?: Record<string, unknown> } = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
      if (!response.ok) throw new Error(data.error || "Could not load your profile.");
      const p = data.profile as Record<string, unknown> | undefined;
      if (p) setForm({ name: String(p.display_name || ""), age: p.age == null ? "" : String(p.age), country: String(p.country || ""), education: String(p.education || ""), currentRole: String(p.current_role || ""), experience: String(p.experience || ""), dreamCareer: String(p.dream_career || ""), skills: (Array.isArray(p.skills) ? p.skills : []).join(", "), interests: (Array.isArray(p.interests) ? p.interests : []).join(", "), weeklyHours: Number(p.weekly_hours) || 5 });
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "We couldn’t load your profile. Check your connection and try again."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  function change(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) { setForm(current => ({ ...current, [e.target.name]: e.target.value })); }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, name: form.name.trim(), dreamCareer: form.dreamCareer.trim(), age: form.age ? Number(form.age) : null, skills: form.skills.split(",").map(x => x.trim()).filter(Boolean), interests: form.interests.split(",").map(x => x.trim()).filter(Boolean), weeklyHours: Number(form.weeklyHours) || 5 }) });
      const text = await response.text();
      let data: { error?: string } = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }
      if (!response.ok) throw new Error(data.error || "Could not save your profile.");
      setMessage("Your profile is up to date.");
    } catch (e) { setError(e instanceof Error && e.message ? e.message : "We couldn’t save your profile. Check your connection and try again."); }
    finally { setBusy(false); }
  }
  const fields: { label: string; name: keyof Profile; type?: string }[] = [{label:"Name",name:"name"},{label:"Age",name:"age",type:"number"},{label:"Country",name:"country"},{label:"Education",name:"education"},{label:"Current role",name:"currentRole"},{label:"Experience",name:"experience"},{label:"Dream career",name:"dreamCareer"},{label:"Skills, separated by commas",name:"skills"},{label:"Interests, separated by commas",name:"interests"}];
  return <div className="page-wrap"><header className="topbar"><div className="crumb">CAREERNOVA <span>›</span> PROFILE &amp; PREFERENCES</div></header><section className="tool-intro profile-intro"><div className="eyebrow">YOUR PROFILE</div><h1>Your context, your call.</h1><p>Keep Nova’s guidance grounded in who you are and where you want to go.</p></section><section className="tool-card profile-card"><h2>Career context</h2>{loading ? <div className="loading-state" role="status"><LoaderCircle className="spin"/> Loading your profile…</div> : <form onSubmit={save}><div className="profile-form-grid">{fields.map(({label,name,type})=><label className="field" key={name}>{label}<input name={name} type={type||"text"} value={form[name]} onChange={change} required={name==="name"||name==="dreamCareer"} min={name==="age"?13:undefined} max={name==="age"?120:undefined} maxLength={typeof form[name]==="string"?name==="skills"||name==="interests"?3000:200:undefined}/></label>)}<label className="field">Hours per week<input name="weeklyHours" type="number" min={1} max={60} value={form.weeklyHours} onChange={change} required/></label></div>{error&&<p className="form-error" role="alert">{error}<button type="button" className="button button-secondary" onClick={load}>Reload profile</button></p>}{message&&<p className="profile-message" role="status">{message}</p>}<button className="button button-primary tool-submit" type="submit" disabled={busy||!form.name.trim()||!form.dreamCareer.trim()}>{busy?<><LoaderCircle className="spin" size={15}/> Saving…</>:<>Save profile <ArrowRight size={14}/></>}</button></form>}</section></div>;
}
