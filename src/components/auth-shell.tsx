"use client";

import Link from "next/link";
import { Check, Compass, ShieldCheck, Target, TrendingUp } from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useLanguage } from "@/components/language-provider";
import { ThemeToggle } from "@/components/theme-provider";

const highlightKeys = [
  { icon: Compass, titleKey: "auth.h1Title" as const, textKey: "auth.h1Text" as const },
  { icon: Target, titleKey: "auth.h2Title" as const, textKey: "auth.h2Text" as const },
  { icon: TrendingUp, titleKey: "auth.h3Title" as const, textKey: "auth.h3Text" as const },
];

export function AuthShell({
  mode,
  children,
}: {
  mode: "sign-in" | "sign-up" | "setup";
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const headline =
    mode === "sign-up"
      ? t("auth.headlineUp")
      : mode === "setup"
        ? t("auth.headlineSetup")
        : t("auth.headlineIn");

  const lede =
    mode === "sign-up"
      ? t("auth.ledeUp")
      : mode === "setup"
        ? t("auth.ledeSetup")
        : t("auth.ledeIn");

  return (
    <main className="auth-layout">
      <section className="auth-showcase" aria-label="About CareerNova AI">
        <div className="auth-showcase-inner">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <Link className="brand" href="/">
              <span className="brand-mark">c</span>careernova
              <span className="brand-ai">AI</span>
            </Link>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Link href="/" className="home-back-btn" aria-label="Back to Home">
                <span aria-hidden="true">🏠</span>
                <span>Back to Home</span>
              </Link>
              <ThemeToggle compact />
              <LanguageSwitcher compact />
            </div>
          </div>

          <div className="auth-copy">
            <span className="auth-kicker">
              <ShieldCheck size={14} />
              {t("auth.kicker")}
            </span>
            <h1>{headline}</h1>
            <p>{lede}</p>
          </div>

          <div className="auth-highlights">
            {highlightKeys.map((item) => (
              <div className="auth-highlight" key={item.titleKey}>
                <span className="auth-highlight-icon">
                  <item.icon size={16} />
                </span>
                <div>
                  <h2>{t(item.titleKey)}</h2>
                  <p>{t(item.textKey)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="auth-trust">
            <Check size={14} />
            <span>{t("auth.googleNote")}</span>
          </div>
        </div>
      </section>

      <section className="auth-panel">
        <div
          className="auth-panel-mobile-brand"
          style={{ width: "100%", maxWidth: 430, position: "sticky", top: 10, zIndex: 20 }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <Link href="/" className="home-back-btn" aria-label="Back to Home">
              <span aria-hidden="true">🏠</span>
              <span>Back to Home</span>
            </Link>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <ThemeToggle compact />
              <LanguageSwitcher compact />
            </div>
          </div>
        </div>
        <div className="auth-panel-card">{children}</div>
      </section>
    </main>
  );
}
