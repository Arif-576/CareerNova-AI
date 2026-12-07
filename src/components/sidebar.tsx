"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  ChevronDown,
  Compass,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Map,
  Mic2,
  Settings,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";

const primaryLinks = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/applications", label: "Job search", icon: BriefcaseBusiness },
  { href: "/insights", label: "Search analytics", icon: BarChart3 },
  { href: "/interview-intelligence", label: "Interview intelligence", icon: Mic2 },
  { href: "/network", label: "Network CRM", icon: Users },
  { href: "/outcomes", label: "Offers & outcomes", icon: Trophy },
];

const toolLinks = [
  { href: "/career-os", label: "Career memory", icon: HeartPulse },
  { href: "/career", label: "Career explorer", icon: Compass },
  { href: "/roadmap", label: "My roadmap", icon: Map },
  { href: "/resume", label: "Resume studio", icon: FileText },
  { href: "/interview", label: "Interview simulator", icon: Mic2 },
  { href: "/goals", label: "Goals & progress", icon: Target },
  { href: "/learning", label: "Learning library", icon: BookOpen },
];

type NavItem = { href: string; label: string; icon: LucideIcon };

function NavLink({ item, path, onNavigate }: { item: NavItem; path: string; onNavigate: () => void }) {
  return (
    <Link
      onClick={onNavigate}
      href={item.href}
      className={`side-link ${path === item.href ? "active" : ""}`}
      aria-current={path === item.href ? "page" : undefined}
    >
      <item.icon size={17} />
      {item.label}
    </Link>
  );
}

export function Sidebar({ open: controlledOpen, onClose }: { open?: boolean; onClose?: () => void }) {
  const path = usePathname();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const moreActive = toolLinks.some((item) => path === item.href);

  function close() {
    if (onClose) onClose();
    else setInternalOpen(false);
  }

  return (
    <>
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={close} />}
      <aside id="workspace-sidebar" className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link href="/dashboard" className="brand side-brand" onClick={close}>
          <span className="brand-mark">c</span>careernova<span className="brand-ai">AI</span>
        </Link>
        <button className="sidebar-close" onClick={close} aria-label="Close navigation">
          <X size={16} />
        </button>

        <div className="side-workspace">
          <div className="workspace-avatar">C</div>
          <div>
            <b>Your workspace</b>
            <small>Private workspace</small>
          </div>
        </div>

        <div className="side-caption">WORKSPACE</div>
        <nav aria-label="Main navigation">
          {primaryLinks.map((item) => (
            <NavLink key={item.href} item={item} path={path} onNavigate={close} />
          ))}
          <details className="side-tools" open={moreActive || undefined}>
            <summary>
              Career tools <ChevronDown size={14} />
            </summary>
            <div>
              {toolLinks.map((item) => (
                <NavLink key={item.href} item={item} path={path} onNavigate={close} />
              ))}
            </div>
          </details>
        </nav>

        <div className="side-bottom">
          <div className="nova-card">
            <div className="nova-spark">
              <Sparkles size={14} />
            </div>
            <b>One useful step at a time.</b>
            <p>Your next job-search action is ready when you are.</p>
            <Link href="/dashboard" onClick={close}>
              See today’s plan <span>→</span>
            </Link>
          </div>
          <Link onClick={close} className={`side-link ${path === "/profile" ? "active" : ""}`} href="/profile">
            <Settings size={16} />
            Settings
          </Link>
          <Link onClick={close} href="/profile" className="side-user">
            <div className="user-avatar">
              <UserRound size={15} />
            </div>
            <div>
              <b>Profile & preferences</b>
              <small>Manage your details</small>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
