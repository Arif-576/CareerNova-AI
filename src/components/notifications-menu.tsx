"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Bell, CalendarClock, Sparkles } from "lucide-react";

type WorkspaceNotification = {
  id: string;
  title: string;
  body: string;
  href: string;
  severity: "urgent" | "warn" | "info";
  category: string;
  dateLabel: string;
};

const STORAGE_KEY = "careernova-read-notifs";

export function NotificationsMenu() {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<WorkspaceNotification[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) setReadIds(JSON.parse(saved));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.notifications)) {
        setItems(data.notifications);
      }
    } catch {
      // Fail gracefully without noisy chrome
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function persistRead(next: string[]) {
    setReadIds(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next.slice(-80)));
    } catch {
      // Ignore storage access errors
    }
  }

  function markAllRead() {
    const merged = Array.from(new Set([...readIds, ...items.map((i) => i.id)]));
    persistRead(merged);
  }

  function openNotification(item: WorkspaceNotification) {
    if (!readIds.includes(item.id)) {
      persistRead([...readIds, item.id]);
    }
    setOpen(false);
    router.push(item.href);
  }

  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  return (
    <div className="notif-wrap" ref={wrapRef}>
      <button
        type="button"
        className="notif-trigger"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void load();
        }}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
      >
        <Bell size={17} />
        {unreadCount > 0 && <span className="notif-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel" role="region" aria-label="Workspace notifications">
          <div className="notif-head">
            <b>Notifications</b>
            {unreadCount > 0 ? (
              <button type="button" onClick={markAllRead}>
                Mark all read
              </button>
            ) : (
              <button type="button" onClick={() => void load()}>
                {loading ? "Refreshing…" : "Refresh"}
              </button>
            )}
          </div>

          <div className="notif-list">
            {items.length ? (
              items.map((item) => {
                const unread = !readIds.includes(item.id);
                const Icon =
                  item.severity === "urgent"
                    ? AlertCircle
                    : item.severity === "warn"
                      ? CalendarClock
                      : Sparkles;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`notif-item ${unread ? "unread" : ""}`}
                    onClick={() => openNotification(item)}
                    style={{ width: "100%", borderLeft: 0, borderRight: 0, borderTop: 0, textAlign: "left", cursor: "pointer", background: unread ? "var(--glass-tint)" : "transparent" }}
                  >
                    <span className={`notif-icon ${item.severity === "urgent" ? "urgent" : item.severity === "warn" ? "warn" : ""}`}>
                      <Icon size={15} />
                    </span>
                    <span className="notif-copy">
                      <b>{item.title}</b>
                      <p>{item.body}</p>
                      <small>
                        {item.category} · {item.dateLabel}
                      </small>
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="notif-empty">
                You’re caught up. Follow-ups, offer deadlines, and role fit prompts will show up here.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
