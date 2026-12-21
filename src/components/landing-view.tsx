"use client";

import Link from "next/link";
import { ArrowRight, Sparkles, Target, TrendingUp, Compass, Check, ChevronRight, Mic } from "lucide-react";
import heroGlassImg from "@/assets/images/hero_glass_backdrop_1796795952404.jpg";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/components/language-provider";
import { NovaAvatar } from "@/components/nova-avatar";
import { ThemeToggle } from "@/components/theme-provider";

const featureKeys = [
  { icon: Compass, titleKey: "land.f1Title" as const, textKey: "land.f1Text" as const },
  { icon: Target, titleKey: "land.f2Title" as const, textKey: "land.f2Text" as const },
  { icon: TrendingUp, titleKey: "land.f3Title" as const, textKey: "land.f3Text" as const },
];

export function LandingView() {
  const { t } = useLanguage();

  return (
    <main className="marketing" id="top">
      <nav className="marketing-nav">
        <Link className="brand" href="/">
          <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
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

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles size={14} /> {t("land.eyebrow")}
          </div>
          <h1>
            {t("land.heroTitle1")}
            <br />
            <span>{t("land.heroTitle2")}</span>
          </h1>
          <p className="hero-lede">
            🎯 1-Click Career Score · 🗺️ Visual Quest Map · 🎬 Instant Videos &amp; Projects
          </p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" href="/sign-up">
              {t("land.ctaPrimary")} <ArrowRight size={17} />
            </Link>
            <Link className="text-link" href="/sign-in">
              <Mic size={15} /> {t("auth.signIn")} <ChevronRight size={16} />
            </Link>
          </div>
          <div className="hero-proof">
            <div className="proof-check">
              <Check size={15} />
            </div>
            <p>
              <b>{t("land.trustPrefix")}</b>
              <br />
              🔥 Daily XP · 6 Indian &amp; English Languages · Voice AI Coach
            </p>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-glass-backdrop" aria-hidden="true">
            <img src={heroGlassImg.src} alt="" referrerPolicy="no-referrer" />
          </div>
          <div className="visual-glow" />
          <div className="career-card">
            <div className="card-top">
              <span className="eyebrow-sm">LEVEL 3 · QUEST BUILDER</span>
              <span className="landing-xp-pill">420 XP · 🔥 5d</span>
            </div>
            <div className="profile-row">
              <div className="profile-avatar">S</div>
              <div>
                <b>{t("land.cardProfile")}</b>
                <small>{t("land.cardMatchRole")} Track</small>
              </div>
            </div>
            <div className="score-row">
              <div>
                <small>{t("land.cardScoreLabel")}</small>
                <div className="score">
                  <strong>76</strong>
                  <span>/100</span>
                  <i>+16% ready</i>
                </div>
              </div>
              <div className="score-ring">
                <span>76%</span>
              </div>
            </div>
            <div className="mini-divider" />
            <div className="next-label">
              <span>🗺️ CAREER JOURNEY MAP</span>
              <span>3/5</span>
            </div>
            <div className="landing-journey-strip" aria-label="5-stage Career Journey">
              <span className="done">🏠 Camp</span>
              <i>→</i>
              <span className="done">⚔️ Forest</span>
              <i>→</i>
              <span className="active">🚀 Launch</span>
              <i>→</i>
              <span>💼 Arena</span>
              <i>→</i>
              <span>👑 Kingdom</span>
            </div>
            <div className="insight" style={{ marginTop: 12 }}>
              <NovaAvatar size={32} alt="Nova AI" />
              <div style={{ fontSize: 12, lineHeight: 1.45, color: "var(--body)" }}>
                <div>
                  <b>🎯 Next Mission:</b> Ship Design System Lab
                </div>
                <div>
                  <b>⏱ Time:</b> 2.5 hrs · <b>📈 Impact:</b>{" "}
                  <span style={{ color: "var(--emerald)", fontWeight: 700 }}>+16% match</span>
                </div>
              </div>
            </div>
          </div>
          <div className="floating-match">
            <div className="match-icon">
              <TrendingUp size={17} />
            </div>
            <div>
              <small>{t("land.cardMatchLabel")}</small>
              <b>{t("land.cardMatchRole")}</b>
            </div>
            <strong>92%</strong>
          </div>
          <div className="decor-dot d1" />
          <div className="decor-dot d2" />
        </div>
      </section>

      <div className="trust-strip">
        <span>5-STAGE CAREER GAME</span>
        <div>
          <span>🏠 Beginner Camp</span>
          <i /> <span>⚔️ Skill Forest</span>
          <i /> <span>🚀 Project Launch Pad</span>
          <i /> <span>💼 Interview Arena</span>
          <i /> <span>👑 Dream Job Kingdom</span>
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
        <Link className="brand" href="/">
          <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
        </Link>
        <span>{t("land.footerTag")}</span>
        <span>© 2026 CareerNova AI</span>
      </footer>
    </main>
  );
}
