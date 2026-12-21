"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  ChevronDown,
  FileText,
  HeartPulse,
  LayoutDashboard,
  Map,
  Mic2,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { CareerNovaLogo } from "@/components/careernova-logo";
import { useLanguage } from "@/components/language-provider";
import { NovaAvatar } from "@/components/nova-avatar";
import type { TranslationKey } from "@/lib/i18n";

const ADV_STORAGE_KEY = "careernova_show_advanced";

const primaryLinks: { href: string; labelKey: TranslationKey; icon: LucideIcon; matchPaths?: string[] }[] = [
  { href: "/dashboard", labelKey: "nav.overview", icon: LayoutDashboard },
  { href: "/applications", labelKey: "nav.jobs", icon: BriefcaseBusiness },
  { href: "/career", labelKey: "nav.explorer", icon: Sparkles, matchPaths: ["/career", "/roadmap"] },
  { href: "/learning", labelKey: "nav.learning", icon: BookOpen },
  { href: "/interview", labelKey: "nav.interview", icon: Mic2, matchPaths: ["/interview", "/resume"] },
];

const advancedLinks: { href: string; labelKey: TranslationKey; icon: LucideIcon }[] = [
  { href: "/resume", labelKey: "nav.resume", icon: FileText },
  { href: "/roadmap", labelKey: "nav.roadmap", icon: Map },
  { href: "/career-os", labelKey: "nav.memory", icon: HeartPulse },
  { href: "/network", labelKey: "nav.network", icon: Users },
  { href: "/outcomes", labelKey: "nav.outcomes", icon: Trophy },
  { href: "/insights", labelKey: "nav.analytics", icon: BarChart3 },
  { href: "/interview-intelligence", labelKey: "nav.interviewIntel", icon: Mic2 },
  { href: "/goals", labelKey: "nav.goals", icon: Target },
];

type NavItem = { href: string; labelKey: TranslationKey; icon: LucideIcon; matchPaths?: string[] };

function NavLink({ item, label, path, onNavigate }: { item: NavItem; label: string; path: string; onNavigate: () => void }) {
  const isActive = item.matchPaths ? item.matchPaths.includes(path) : path === item.href;
  return (
    <Link
      onClick={onNavigate}
      href={item.href}
      className={`side-link ${isActive ? "active" : ""}`}
      aria-current={isActive ? "page" : undefined}
    >
      <item.icon size={17} />
      {label}
    </Link>
  );
}

export function Sidebar({ open: controlledOpen, onClose }: { open?: boolean; onClose?: () => void }) {
  const path = usePathname();
  const { t } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const onAdvancedRoute = advancedLinks.some((item) => path === item.href);

  useEffect(() => {
    try {
      if (localStorage.getItem(ADV_STORAGE_KEY) === "1") {
        setShowAdvanced(true);
      }
    } catch {}
  }, []);

  function toggleAdvanced() {
    const next = !showAdvanced;
    setShowAdvanced(next);
    try {
      localStorage.setItem(ADV_STORAGE_KEY, next ? "1" : "0");
    } catch {}
  }

  function close() {
    if (onClose) onClose();
    else setInternalOpen(false);
  }

  return (
    <>
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={close} />}
      <aside id="workspace-sidebar" className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link href="/dashboard" className="brand side-brand" onClick={close} aria-label="CareerNova AI Home">
          <CareerNovaLogo size={30} />
        </Link>
        <button className="sidebar-close" onClick={close} aria-label="Close navigation">
          <X size={16} />
        </button>

        <div className="side-caption">YOUR WORKSPACE</div>
        <nav aria-label="Main navigation">
          {primaryLinks.map((item) => (
            <NavLink key={item.href} item={item} label={t(item.labelKey)} path={path} onNavigate={close} />
          ))}

          {(showAdvanced || onAdvancedRoute) && (
            <details className="side-tools" open={onAdvancedRoute || undefined}>
              <summary>
                {t("nav.careerTools")} <ChevronDown size={14} />
              </summary>
              <div>
                {advancedLinks.map((item) => (
                  <NavLink key={item.href} item={item} label={t(item.labelKey)} path={path} onNavigate={close} />
                ))}
              </div>
            </details>
          )}
        </nav>

        <div className="side-bottom">
          <button
            type="button"
            onClick={toggleAdvanced}
            className="side-adv-toggle"
            aria-expanded={showAdvanced || onAdvancedRoute}
          >
            <SlidersHorizontal size={13} />
            {showAdvanced ? "Hide advanced tools" : "Show advanced tools"}
          </button>

          <div className="nova-card">
            <div className="nova-spark">
              <NovaAvatar size={26} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".6px" }}>NOVA AI</span>
            </div>
            <b>{t("nav.novaCardTitle")}</b>
            <p>{t("nav.novaCardBody")}</p>
            <Link href="/career" onClick={close}>
              {t("dash.exploreCareer")} <span>→</span>
            </Link>
          </div>

          <Link onClick={close} href="/profile" className={`side-user ${path === "/profile" ? "active" : ""}`}>
            <div className="user-avatar">
              <UserRound size={15} />
            </div>
            <div>
              <b>{t("nav.profilePrefs")}</b>
              <small>{t("nav.manageDetails")}</small>
            </div>
          </Link>
        </div>
      </aside>
    </>
  );
}
