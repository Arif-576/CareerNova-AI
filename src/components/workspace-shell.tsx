"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, UserRound, X } from "lucide-react";
import { Sidebar } from "@/components/sidebar";
import { ProductAnalytics } from "@/components/product-analytics";
import { CommandPalette } from "@/components/command-palette";
import { NotificationsMenu } from "@/components/notifications-menu";

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/applications": "Job search",
  "/insights": "Search analytics",
  "/interview-intelligence": "Interview intelligence",
  "/network": "Network CRM",
  "/outcomes": "Offers & outcomes",
  "/career-os": "Career memory",
  "/career": "Career explorer",
  "/roadmap": "My roadmap",
  "/resume": "Resume studio",
  "/interview": "Interview simulator",
  "/goals": "Goals & progress",
  "/learning": "Learning library",
  "/profile": "Profile & settings",
};

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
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

  const routeLabel = ROUTE_TITLES[pathname] || "Workspace";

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
              <span>Search, jump, or ask Nova…</span>
              <kbd>⌘K</kbd>
            </button>
            <NotificationsMenu />
            <Link href="/profile" className="top-avatar" aria-label="Profile settings">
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
