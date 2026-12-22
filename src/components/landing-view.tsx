"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  FileText,
  Flame,
  Globe2,
  Home,
  Lock,
  Map,
  Mic,
  Network,
  Play,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Zap,
} from "lucide-react";
import islandFoundationsImg from "@/assets/images/island_foundations_1797860467472.jpg";
import islandSkillsImg from "@/assets/images/island_skills_1797860467725.jpg";
import islandProjectsImg from "@/assets/images/island_projects_1797860468837.jpg";
import islandInterviewImg from "@/assets/images/island_interview_1797860470361.jpg";
import islandKingdomImg from "@/assets/images/island_kingdom_1797860471010.jpg";
import nextMissionRocketImg from "@/assets/images/next_mission_rocket_1797860469293.jpg";
import { CareerNovaLogo } from "@/components/careernova-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-provider";

type PreviewIsland = {
  level: number;
  label: string;
  status: "completed" | "active" | "locked";
  img: string;
  alt: string;
  missionTitle: string;
  duration: string;
  impact: string;
  courseTitle: string;
  provider: string;
  difficulty: string;
  courseDuration: string;
};

const PREVIEW_ISLANDS: PreviewIsland[] = [
  {
    level: 1,
    label: "Foundations",
    status: "completed",
    img: islandFoundationsImg.src,
    alt: "Level 1 Foundations floating island",
    missionTitle: "Set Target Role & Score",
    duration: "15 mins",
    impact: "+8% clarity",
    courseTitle: "Career Mapping Quickstart",
    provider: "CareerNova Guide",
    difficulty: "Beginner",
    courseDuration: "25m",
  },
  {
    level: 2,
    label: "Skill Development",
    status: "active",
    img: islandSkillsImg.src,
    alt: "Level 2 Skill Development camp floating island",
    missionTitle: "Learn React Hooks",
    duration: "30 mins",
    impact: "+12% job match",
    courseTitle: "React for Beginners",
    provider: "by freeCodeCamp",
    difficulty: "Beginner",
    courseDuration: "2h 30m",
  },
  {
    level: 3,
    label: "Build Projects",
    status: "locked",
    img: islandProjectsImg.src,
    alt: "Level 3 Build Projects launch floating island",
    missionTitle: "Ship Portfolio App",
    duration: "2 hrs",
    impact: "+16% recruiter trust",
    courseTitle: "Full-Stack TypeScript Project",
    provider: "by freeCodeCamp",
    difficulty: "Intermediate",
    courseDuration: "3h 10m",
  },
  {
    level: 4,
    label: "Interview Prep",
    status: "locked",
    img: islandInterviewImg.src,
    alt: "Level 4 Interview Preparation mountain floating island",
    missionTitle: "Timed Voice STAR Drill",
    duration: "20 mins",
    impact: "+14% readiness",
    courseTitle: "Frontend System Interviews",
    provider: "by CS50 & Nova",
    difficulty: "Intermediate",
    courseDuration: "1h 45m",
  },
  {
    level: 5,
    label: "Dream Career",
    status: "locked",
    img: islandKingdomImg.src,
    alt: "Level 5 Dream Career castle floating island",
    missionTitle: "Review & Compare Offers",
    duration: "25 mins",
    impact: "Offer ready",
    courseTitle: "Negotiation Playbook",
    provider: "CareerNova Guide",
    difficulty: "All Levels",
    courseDuration: "45m",
  },
];

const CAPABILITIES = [
  { icon: Target, color: "#ec4899", bg: "rgba(236,72,153,.12)", title: "AI Career Guidance" },
  { icon: FileText, color: "#2563eb", bg: "rgba(37,99,235,.12)", title: "Resume Builder & Analysis" },
  { icon: BriefcaseBusiness, color: "#ea580c", bg: "rgba(251,146,60,.14)", title: "Smart Job Matches" },
  { icon: BookOpen, color: "#059669", bg: "rgba(16,185,129,.12)", title: "Personalized Courses (with Videos)" },
  { icon: Mic, color: "#8b5cf6", bg: "rgba(139,92,246,.12)", title: "Voice Input & AI Interviews" },
  { icon: Network, color: "#4f7cff", bg: "rgba(79,124,255,.12)", title: "Gamified Roadmap & Skill Tree" },
  {
    icon: Globe2,
    color: "#0284c7",
    bg: "rgba(34,211,238,.16)",
    title: "Multi-Language Support",
    sub: "EN, தமிழ், हिन्दी, తెలుగు, ಕನ್ನಡ, മലയാളം",
  },
];

const featureKeys = [
  { icon: Compass, titleKey: "land.f1Title" as const, textKey: "land.f1Text" as const },
  { icon: Target, titleKey: "land.f2Title" as const, textKey: "land.f2Text" as const },
  { icon: TrendingUp, titleKey: "land.f3Title" as const, textKey: "land.f3Text" as const },
];

export function LandingView() {
  const { t, lang } = useLanguage();
  const [activeLevel, setActiveLevel] = useState(2);
  const activeIsland = PREVIEW_ISLANDS.find((i) => i.level === activeLevel) || PREVIEW_ISLANDS[1];
  const isEnglish = lang === "en";

  return (
    <main className="marketing" id="top">
      <nav className="marketing-nav" aria-label="Primary navigation">
        <Link className="brand" href="/" aria-label="CareerNova AI Home">
          <CareerNovaLogo size={34} />
        </Link>
        <div className="nav-links">
          <Link href="/" className="home-back-btn" aria-label="Home">
            <span aria-hidden="true">🏠</span>
            <span>Home</span>
          </Link>
          <a href="#how">{t("land.howItWorks")}</a>
          <a href="#features">{t("land.whatYouGet")}</a>
          <ThemeToggle compact />
          <LanguageSwitcher compact />
          <Link href="/sign-in">{t("auth.signIn")}</Link>
          <Link className="button button-primary nav-cta" href="/sign-up">
            {t("auth.signUp")} <ArrowRight size={15} />
          </Link>
        </div>
      </nav>

      {/* Reference-Matched Hero: Left Copy + Capabilities | Right Live Desktop & Mobile Showcase */}
      <section className="hero" aria-label="CareerNova AI overview">
        <div className="hero-copy">
          <div className="hero-os-kicker">
            <Rocket size={15} color="#fb923c" />
            <span>AI Career Operating System</span>
          </div>

          {isEnglish ? (
            <h1>
              Your AI Partner to Build, Grow &amp; Land Your{" "}
              <span className="hero-underline-wrap">
                <span className="hero-grad-accent">Dream Job</span>
                <svg
                  className="hero-underline-svg"
                  viewBox="0 0 260 14"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10.5C72 3.5 186 2.5 256 7.5"
                    stroke="url(#heroUnderlineGrad)"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="heroUnderlineGrad" x1="0" y1="0" x2="260" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#EC4899" />
                      <stop offset="55%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#4F7CFF" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h1>
          ) : (
            <h1>
              {t("land.heroTitle1")}
              <br />
              <span className="hero-grad-accent">{t("land.heroTitle2")}</span>
            </h1>
          )}

          <p className="hero-lede">
            A personalized, AI-powered career platform that turns your goals into real opportunities.
          </p>

          <div className="hero-actions">
            <Link className="button button-primary button-large" href="/sign-up">
              {t("land.ctaPrimary")} <ArrowRight size={17} />
            </Link>
            <Link className="text-link" href="/sign-in">
              {t("auth.signIn")} <ChevronRight size={16} />
            </Link>
          </div>

          <div className="hero-cap-list" aria-label="Platform capabilities">
            {CAPABILITIES.map((cap) => (
              <div className="hero-cap-item" key={cap.title}>
                <span className="hero-cap-icon" style={{ background: cap.bg, color: cap.color }}>
                  <cap.icon size={15} />
                </span>
                <span>
                  {cap.title}
                  {cap.sub && <span className="hero-cap-sub">{cap.sub}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Interactive Desktop Command Center + Overlapping Live Mobile Companion */}
        <div className="hero-showcase-stage" aria-label="Interactive product preview">
          <div className="hero-sample-note">
            <Sparkles size={13} color="var(--violet)" />
            <span>Interactive sample preview · click any island</span>
          </div>

          <div className="hero-laptop-shell">
            <div className="hero-laptop-screen">
              {/* Mockup Sidebar */}
              <aside className="hl-sidebar" aria-label="Preview navigation">
                <CareerNovaLogo size={20} />
                <div className="hl-nav">
                  <span className="hl-nav-item active">
                    <Home size={13} /> Home
                  </span>
                  <span className="hl-nav-item">
                    <BriefcaseBusiness size={13} /> Jobs
                  </span>
                  <span className="hl-nav-item">
                    <BookOpen size={13} /> Learning
                  </span>
                  <span className="hl-nav-item">
                    <Map size={13} /> Roadmap
                  </span>
                  <span className="hl-nav-item">
                    <Mic size={13} /> Interview
                  </span>
                </div>
              </aside>

              {/* Main Interactive Preview Area */}
              <div className="hl-main">
                <div className="hl-top">
                  <div>
                    <h2>
                      <span aria-hidden="true">👋</span> Welcome back, <span>Arif</span>!
                    </h2>
                    <p>Let&apos;s move you closer to your dream career.</p>
                  </div>
                  <div className="hl-streak">
                    <Flame size={13} color="#fb923c" />
                    <span>Day 12 Streak</span>
                  </div>
                </div>

                {/* KPI Row: Career Score Donut + Next Mission Rocket */}
                <div className="hl-kpi-row">
                  <div className="hl-card hl-score-card">
                    <div>
                      <div className="hl-card-kicker">Career Score</div>
                      <div className="hl-score-num">
                        72<small>/100</small>
                      </div>
                      <span className="hl-score-delta">
                        <TrendingUp size={10} /> +8 this week
                      </span>
                    </div>
                    <div className="hl-donut" aria-hidden="true" />
                  </div>

                  <div className="hl-card hl-mission-card">
                    <div style={{ minWidth: 0 }}>
                      <div className="hl-card-kicker" style={{ color: "var(--violet)" }}>
                        Next Mission
                      </div>
                      <b>{activeIsland.missionTitle}</b>
                      <div className="hl-mission-meta">
                        <span>
                          <Clock3 size={11} /> {activeIsland.duration}
                        </span>
                        <span style={{ color: "var(--emerald)" }}>{activeIsland.impact}</span>
                      </div>
                      <Link
                        href="/sign-up"
                        className="button button-primary"
                        style={{ minHeight: 28, padding: "0 12px", fontSize: 11, borderRadius: 9 }}
                      >
                        <Play size={10} fill="currentColor" /> Start Now
                      </Link>
                    </div>
                    <img
                      src={nextMissionRocketImg.src}
                      alt="Launching mission rocket"
                      className="hl-mission-rocket"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>

                {/* Floating-Island Interactive Roadmap Preview */}
                <div className="hl-card hl-roadmap-card">
                  <div className="hl-roadmap-head">
                    <span>
                      <span aria-hidden="true">🚀</span> Your Career <b>Roadmap</b>
                    </span>
                    <small style={{ color: "var(--muted)", fontWeight: 600 }}>
                      Level {activeIsland.level} selected
                    </small>
                  </div>
                  <div className="hl-island-row" role="tablist" aria-label="Interactive roadmap levels">
                    <svg
                      className="hl-island-arc-svg"
                      viewBox="0 0 500 40"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      <path d="M25 26 Q85 4 140 26" fill="none" stroke="#10b981" strokeWidth="2" strokeDasharray="4 4" opacity="0.7" />
                      <path d="M140 26 Q195 40 250 25" fill="none" stroke="#4f7cff" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
                      <path d="M250 25 Q310 6 365 25" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeDasharray="4 4" opacity="0.55" />
                      <path d="M365 25 Q420 4 475 24" fill="none" stroke="#a855f7" strokeWidth="2" strokeDasharray="4 4" opacity="0.55" />
                    </svg>
                    {PREVIEW_ISLANDS.map((island) => {
                      const isActive = island.level === activeLevel;
                      return (
                        <button
                          key={island.level}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => setActiveLevel(island.level)}
                          className={`hl-island-btn ${island.status} ${isActive ? "active" : ""}`}
                        >
                          <div className="hl-island-img-wrap">
                            <img
                              src={island.img}
                              alt={island.alt}
                              className="hl-island-img"
                              referrerPolicy="no-referrer"
                            />
                            {island.status !== "active" && (
                              <span
                                className={`hl-island-badge ${island.status === "completed" ? "done" : "locked"}`}
                                aria-hidden="true"
                              >
                                {island.status === "completed" ? (
                                  <Check size={10} strokeWidth={3} />
                                ) : (
                                  <Lock size={9} />
                                )}
                              </span>
                            )}
                          </div>
                          <strong>Level {island.level}</strong>
                          <small>{island.label}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Recommended Video Course Card */}
                <div className="hl-card hl-course-card">
                  <Link href="/sign-up" className="hl-course-thumb" aria-label={`Watch ${activeIsland.courseTitle}`}>
                    <span className="hl-course-play">
                      <Play size={12} fill="currentColor" />
                    </span>
                  </Link>
                  <div className="hl-course-copy">
                    <b>{activeIsland.courseTitle}</b>
                    <small>{activeIsland.provider}</small>
                    <div className="hl-course-tags">
                      <span style={{ color: "#d97706" }}>★ {activeIsland.difficulty}</span>
                      <span style={{ color: "var(--muted)" }}>· {activeIsland.courseDuration}</span>
                    </div>
                  </div>
                  <Link
                    href="/sign-up"
                    className="button button-primary"
                    style={{ minHeight: 30, padding: "0 11px", fontSize: 11, borderRadius: 9, flexShrink: 0 }}
                  >
                    <Play size={10} fill="currentColor" /> Watch Now
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Overlapping Live Mobile Companion Preview */}
          <div className="hero-phone-shell" aria-label="Mobile companion preview">
            <div className="hero-phone-screen">
              <div className="hp-header">
                <CareerNovaLogo size={16} />
                <Bell size={13} color="var(--muted)" />
              </div>
              <div className="hp-banner">
                <b>Your Career Journey</b>
                <small>Turn skills into opportunities.</small>
              </div>
              <div className="hp-rows">
                <div className="hp-row">
                  <span className="hp-row-icon" style={{ background: "rgba(236,72,153,.12)", color: "#ec4899" }}>
                    <Target size={12} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>Next Mission</b>
                    <small>{activeIsland.missionTitle}</small>
                  </div>
                  <ChevronRight size={11} color="var(--subtle)" />
                </div>
                <div className="hp-row">
                  <span className="hp-row-icon" style={{ background: "rgba(251,146,60,.14)", color: "#ea580c" }}>
                    <BriefcaseBusiness size={12} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>Job Matches</b>
                    <small>12 roles aligned</small>
                  </div>
                  <ChevronRight size={11} color="var(--subtle)" />
                </div>
                <div className="hp-row">
                  <span className="hp-row-icon" style={{ background: "rgba(16,185,129,.12)", color: "#059669" }}>
                    <BookOpen size={12} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <b>Continue Learning</b>
                    <small>React · 40% complete</small>
                  </div>
                  <ChevronRight size={11} color="var(--subtle)" />
                </div>
              </div>
              <div className="hp-tabbar" aria-hidden="true">
                <span className="active">
                  <Home size={11} /> Home
                </span>
                <span>
                  <BriefcaseBusiness size={11} /> Jobs
                </span>
                <span>
                  <BookOpen size={11} /> Learn
                </span>
                <span>
                  <Sparkles size={11} /> AI
                </span>
                <span>
                  <UserRound size={11} /> Profile
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reference-Matched 3-Outcome Strip */}
      <div className="outcome-strip" aria-label="Key outcomes">
        <div className="outcome-item">
          <span className="outcome-icon" style={{ background: "rgba(139,92,246,.14)", color: "#7c3aed" }}>
            <Zap size={19} />
          </span>
          <div>
            <b>Get Personalized Action Plans</b>
            <small>Know your exact next mission in seconds</small>
          </div>
        </div>
        <div className="outcome-item">
          <span className="outcome-icon" style={{ background: "rgba(16,185,129,.14)", color: "#059669" }}>
            <TrendingUp size={19} />
          </span>
          <div>
            <b>Build In-Demand Skills</b>
            <small>Curated video courses &amp; real projects</small>
          </div>
        </div>
        <div className="outcome-item">
          <span className="outcome-icon" style={{ background: "rgba(236,72,153,.14)", color: "#db2777" }}>
            <Target size={19} />
          </span>
          <div>
            <b>Track Progress &amp; Get Hired Faster</b>
            <small>Gamified roadmap with streaks &amp; milestones</small>
          </div>
        </div>
      </div>

      <section className="feature-section" id="features">
        <div className="section-heading">
          <div className="eyebrow">{t("land.featEyebrow")}</div>
          <h2>
            {t("land.featTitle1")}
            <span>{t("land.featTitle2")}</span>
          </h2>
          <p>Zero clutter. Know your next mission in 3 seconds.</p>
        </div>
        <div className="feature-grid">
          {featureKeys.map((f, i) => (
            <article className="feature-card" key={f.titleKey}>
              <div className={`feature-icon icon-${i}`}>
                <f.icon size={20} />
              </div>
              <div className="feature-number">0{i + 1}</div>
              <h3>{t(f.titleKey)}</h3>
              <p>{t(f.textKey)}</p>
              <Link href="/sign-up">
                ▶ Start Now <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="bottom-cta" id="how">
        <div className="cta-spark">
          <Sparkles size={19} />
        </div>
        <h2>
          {t("land.bottomTitle1")}
          <br />
          {t("land.bottomFind")} <span>{t("land.bottomTitle2")}</span>
        </h2>
        <p>Resume, Voice, or 30-second Chat → Instant Career Score, Videos &amp; Quest Map.</p>
        <Link className="button button-primary button-large" href="/sign-up">
          {t("land.ctaPrimary")} <ArrowRight size={16} />
        </Link>
        <div className="cta-note">
          <Check size={14} /> {t("auth.googleNote")}
        </div>
      </section>

      <footer className="footer">
        <Link className="brand" href="/" aria-label="CareerNova AI Home">
          <CareerNovaLogo size={26} />
        </Link>
        <span>{t("land.footerTag")}</span>
        <span>© 2026 CareerNova AI</span>
      </footer>
    </main>
  );
}
