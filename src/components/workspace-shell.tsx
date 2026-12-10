"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, UserRound, X } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { ProductAnalytics } from "@/components/product-analytics";
import { CommandPalette } from "@/components/command-palette";
import { NotificationsMenu } from "@/components/notifications-menu";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-provider";
import { VoiceAssistant } from "@/components/voice-assistant";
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
            <Link
              href={pathname === "/dashboard" ? "/" : "/dashboard"}
              className="home-back-btn"
              aria-label="Back to Home"
              title={pathname === "/dashboard" ? "Landing home" : "Back to Dashboard Home"}
            >
              <span aria-hidden="true">🏠</span>
              <span>Back to Home</span>
            </Link>
            <div className="workspace-topbar-crumb">
              CAREERNOVA <span>›</span> <span>{routeLabel}</span>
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
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
    </div>
  );
}
