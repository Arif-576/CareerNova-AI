"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, BriefcaseBusiness, Home, Menu, Search, Sparkles, UserRound, X } from "lucide-react";
import { CareerNovaLogo } from "@/components/careernova-logo";
import { Sidebar } from "@/components/sidebar";
import { ProductAnalytics } from "@/components/product-analytics";
import { CommandPalette } from "@/components/command-palette";
import { NotificationsMenu } from "@/components/notifications-menu";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-provider";
import { VoiceAssistant } from "@/components/voice-assistant";
import { CloudSyncButton } from "@/components/firebase-provider";
import { useLanguage } from "@/components/language-provider";
import type { TranslationKey } from "@/lib/i18n";

const ROUTE_TITLE_KEYS: Record<string, TranslationKey> = {
  "/dashboard": "nav.overview",
  "/applications": "nav.jobs",
  "/insights": "nav.analytics",
  "/interview-intelligence": "nav.interviewIntel",
  "/network": "nav.network",
  "/outcomes": "nav.outcomes",
  "/career-os": "nav.memory",
  "/career": "nav.explorer",
  "/roadmap": "nav.roadmap",
  "/resume": "nav.resume",
  "/interview": "nav.interview",
  "/goals": "nav.goals",
  "/learning": "nav.learning",
  "/profile": "nav.settings",
};

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (pathname === "/onboarding") {
    return (
      <>
        <ProductAnalytics />
        {children}
      </>
    );
  }

  const routeKey = ROUTE_TITLE_KEYS[pathname];
  const routeLabel = routeKey ? t(routeKey) : "Workspace";

  return (
    <div className="workspace">
      <ProductAnalytics />
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-topbar-left">
            <button
              type="button"
              className="mobile-menu"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={sidebarOpen}
              aria-controls="workspace-sidebar"
            >
              {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <Link href="/dashboard" className="topbar-mobile-brand" aria-label="CareerNova AI">
              <CareerNovaLogo size={26} iconOnly />
            </Link>
            <Link
              href={pathname === "/dashboard" ? "/" : "/dashboard"}
              className="home-back-btn"
              aria-label="Home"
              title={pathname === "/dashboard" ? "Landing Home" : "Dashboard Home"}
            >
              <span aria-hidden="true">🏠</span>
              <span>Home</span>
            </Link>
            <div className="workspace-topbar-crumb">
              CAREERNOVA AI <span>›</span> <span>{routeLabel}</span>
            </div>
          </div>

          <div className="workspace-topbar-actions">
            <button
              type="button"
              className="cmd-trigger"
              onClick={() => setCmdOpen(true)}
              aria-label="Open AI command palette (Command+K)"
            >
              <Search size={15} />
              <span>{t("nav.searchNova")}</span>
              <kbd>⌘K</kbd>
            </button>
            <CloudSyncButton />
            <VoiceAssistant />
            <ThemeToggle compact />
            <LanguageSwitcher compact />
            <NotificationsMenu />
            <Link href="/profile" className="top-avatar" aria-label={t("nav.profilePrefs")}>
              <UserRound size={15} />
            </Link>
          </div>
        </header>
        {children}
      </main>
      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        <Link href="/dashboard" className={pathname === "/dashboard" ? "active" : ""}>
          <Home size={18} />
          <span>Home</span>
        </Link>
        <Link href="/applications" className={pathname === "/applications" ? "active" : ""}>
          <BriefcaseBusiness size={18} />
          <span>Jobs</span>
        </Link>
        <Link href="/learning" className={pathname === "/learning" ? "active" : ""}>
          <BookOpen size={18} />
          <span>Learn</span>
        </Link>
        <Link href="/career" className={pathname === "/career" || pathname === "/roadmap" ? "active" : ""}>
          <Sparkles size={18} />
          <span>AI</span>
        </Link>
        <Link href="/profile" className={pathname === "/profile" ? "active" : ""}>
          <UserRound size={18} />
          <span>Profile</span>
        </Link>
      </nav>
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
